/**
 * E2E de reseñas. Ejecuta las operaciones de graphql/demo.graphql, así la
 * evidencia entregada queda verificada.
 * OJO: ejecuta runSeed, que BORRA los datos de la base configurada en .env.
 */
import { readFileSync } from 'node:fs';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp, GqlResult } from './utils/gql.js';

const DEMO = readFileSync('graphql/demo.graphql', 'utf8');
const MISSING_ID = '00000000-0000-4000-8000-000000000000';

describe('Review (e2e)', () => {
  let app: INestApplication;
  const tokens: Record<string, string> = {};
  const ids: Record<string, string> = {};

  /** Envía el documento completo y elige la operación, igual que GraphiQL. */
  const run = async (
    operationName: string,
    variables: Record<string, unknown> = {},
    who?: string,
  ): Promise<GqlResult> => {
    const call = request(app.getHttpServer()).post('/graphql');
    if (who) call.set('Authorization', `Bearer ${tokens[who]}`);
    const response = await call.send({
      query: DEMO,
      operationName,
      variables,
    });
    return response.body as GqlResult;
  };

  const ok = async (...args: Parameters<typeof run>) => {
    const result = await run(...args);
    expect(result.errors).toBeUndefined();
    return result.data;
  };

  const code = (result: GqlResult) => result.errors?.[0].extensions.code;

  const book = async (days: number) => {
    const start = Date.now() + days * 86_400_000;
    const data = await ok(
      'CreateBooking',
      {
        createBookingInput: {
          tutorId: ids.tutor1,
          subjectName: 'Cálculo I',
          startAt: new Date(start).toISOString(),
          endAt: new Date(start + 3_600_000).toISOString(),
        },
      },
      'ana',
    );
    return data.createBooking.id as string;
  };

  const finish = async (id: string) => {
    await ok('ConfirmBooking', { id }, 'tutor1');
    await ok('CompleteBooking', { id }, 'tutor1');
  };

  const review = (
    bookingId: string,
    who?: string,
    input: Record<string, unknown> = {},
  ) =>
    run(
      'CreateReview',
      {
        createReviewInput: {
          bookingId,
          rating: 5,
          comment: 'Explica muy claro',
          ...input,
        },
      },
      who,
    );

  beforeAll(async () => {
    app = await createTestApp();
    await ok('RunSeed', { key: process.env.SEED_KEY });

    const accounts = {
      admin: process.env.ADMIN_EMAIL!,
      ana: 'ana@example.com',
      luis: 'luis@example.com',
      tutor1: 'tutor1@example.com',
      tutor2: 'tutor2@example.com',
    };
    for (const [who, email] of Object.entries(accounts)) {
      const password =
        who === 'admin' ? process.env.ADMIN_PASSWORD : 'Secreta123';
      const data = await ok('Login', { loginInput: { email, password } });
      tokens[who] = data.login.token;
      ids[who] = data.login.id;
    }
    ids.booking = await book(2);
  });

  afterAll(async () => {
    await app.close();
  });

  it('rejects reviews on bookings that are not COMPLETED', async () => {
    expect(code(await review(ids.booking, 'ana'))).toBe('BAD_REQUEST');
    await ok('ConfirmBooking', { id: ids.booking }, 'tutor1');
    expect(code(await review(ids.booking, 'ana'))).toBe('BAD_REQUEST');
    await ok('CompleteBooking', { id: ids.booking }, 'tutor1');
  });

  it('rejects missing token, wrong role and foreign bookings', async () => {
    expect(code(await review(ids.booking))).toBe('UNAUTHENTICATED');
    expect(code(await review(ids.booking, 'tutor1'))).toBe('FORBIDDEN');
    expect(code(await review(ids.booking, 'luis'))).toBe('FORBIDDEN');
    expect(code(await review(MISSING_ID, 'ana'))).toBe('NOT_FOUND');
  });

  it('validates the input', async () => {
    for (const input of [
      { rating: 0 },
      { rating: 6 },
      { comment: '   a   ' },
      { comment: 'x'.repeat(501) },
      { bookingId: 'abc' },
    ]) {
      expect(code(await review(ids.booking, 'ana', input))).toBe('BAD_REQUEST');
    }
    expect(
      (await review(ids.booking, 'ana', { rating: 4.5 })).errors,
    ).toBeDefined();
  });

  it('creates exactly one review per booking', async () => {
    const created = await review(ids.booking, 'ana', {
      comment: '  Muy puntual  ',
    });
    expect(created.errors).toBeUndefined();
    expect(created.data.createReview).toMatchObject({
      rating: 5,
      comment: 'Muy puntual',
      student: { id: ids.ana },
      booking: { id: ids.booking, status: 'COMPLETED' },
    });
    ids.review = created.data.createReview.id;
    expect(code(await review(ids.booking, 'ana'))).toBe('CONFLICT');
  });

  it('answers CONFLICT to simultaneous duplicates', async () => {
    for (const days of [4, 5, 6]) {
      const bookingId = await book(days);
      await finish(bookingId);
      const results = await Promise.all(
        Array.from({ length: 8 }, () =>
          review(bookingId, 'ana', { rating: 3 }),
        ),
      );
      expect(results.filter((r) => !r.errors)).toHaveLength(1);
      expect(results.filter((r) => code(r) === 'CONFLICT')).toHaveLength(7);
    }
  });

  it('resolves the relation between bookings and reviews', async () => {
    const detail = await ok('BookingWithReview', { id: ids.booking }, 'tutor1');
    expect(detail.booking.review.id).toBe(ids.review);

    const mine = await ok('MyBookings', {}, 'ana');
    expect(
      mine.myBookings.every((b: { review: unknown }) => b.review !== null),
    ).toBe(true);

    const pending = await book(8);
    const empty = await ok('ReviewByBooking', { bookingId: pending }, 'ana');
    expect(empty.reviewByBooking).toBeNull();
    expect(
      code(await run('ReviewByBooking', { bookingId: ids.booking }, 'luis')),
    ).toBe('FORBIDDEN');
  });

  it('lists reviews and hides private bookings from outsiders', async () => {
    const asOwner = await ok('GetReview', { id: ids.review }, 'ana');
    expect(asOwner.review.booking.id).toBe(ids.booking);
    const outsider = await ok('GetReview', { id: ids.review }, 'luis');
    expect(outsider.review.comment).toBe('Muy puntual');
    expect(outsider.review.booking).toBeNull();

    expect((await ok('MyReviews', {}, 'ana')).myReviews).toHaveLength(4);
    expect((await ok('MyReviews', {}, 'tutor1')).myReviews).toHaveLength(4);
    expect((await ok('MyReviews', {}, 'luis')).myReviews).toHaveLength(0);

    expect(code(await run('AllReviews', {}, 'ana'))).toBe('FORBIDDEN');
    expect((await ok('AllReviews', {}, 'admin')).allReviews).toHaveLength(4);

    // Promedio y total sobre todo (5, 3, 3, 3) aunque se pagine
    const rated = await ok(
      'TutorReviews',
      { tutorId: ids.tutor1, paginationInput: { limit: 2 } },
      'luis',
    );
    expect(rated.tutorReviews).toMatchObject({ count: 4, average: 3.5 });
    expect(rated.tutorReviews.reviews).toHaveLength(2);

    const unrated = await ok('TutorReviews', { tutorId: ids.tutor2 }, 'ana');
    expect(unrated.tutorReviews).toMatchObject({
      count: 0,
      average: 0,
      reviews: [],
    });
    expect(
      code(await run('TutorReviews', { tutorId: MISSING_ID }, 'ana')),
    ).toBe('NOT_FOUND');
  });

  it('lets only the author or admin update and delete', async () => {
    const change = (who: string, updateReviewInput: Record<string, unknown>) =>
      run('UpdateReview', { id: ids.review, updateReviewInput }, who);

    for (const who of ['luis', 'tutor1']) {
      expect(code(await change(who, { rating: 1 }))).toBe('FORBIDDEN');
      expect(code(await run('DeleteReview', { id: ids.review }, who))).toBe(
        'FORBIDDEN',
      );
    }
    for (const input of [{}, { rating: null }, { rating: 9 }]) {
      expect(code(await change('ana', input))).toBe('BAD_REQUEST');
    }
    const updated = await change('ana', { rating: 4 });
    expect(updated.data.updateReview).toMatchObject({
      rating: 4,
      comment: 'Muy puntual',
    });

    await ok('DeleteReview', { id: ids.review }, 'admin');
    expect(code(await run('GetReview', { id: ids.review }, 'ana'))).toBe(
      'NOT_FOUND',
    );
    // Tras borrarla, la reserva se puede volver a reseñar
    expect((await review(ids.booking, 'ana')).errors).toBeUndefined();
  });

  it('runs the seed again with bookings and reviews present', async () => {
    const data = await ok('RunSeed', { key: process.env.SEED_KEY });
    expect(data.runSeed.message).toBe('SEED EXECUTED');
    // ListUsers completa el uso de todas las operaciones del documento
    const login = await ok('Login', {
      loginInput: { email: 'ana@example.com', password: 'Secreta123' },
    });
    tokens.ana = login.login.token;
    expect((await ok('ListUsers', {}, 'ana')).users).toHaveLength(5);
  });
});
