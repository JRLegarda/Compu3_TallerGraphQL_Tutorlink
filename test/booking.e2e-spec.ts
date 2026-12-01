/**
 * E2E de reservas y administración de usuarios.
 * OJO: ejecuta runSeed, que BORRA los datos de la base configurada en .env.
 */
import { INestApplication } from '@nestjs/common';
import { createTestApp, gqlClient, GqlResult } from './utils/gql.js';

const MISSING_ID = '00000000-0000-4000-8000-000000000000';
const BOOKING =
  'id status subjectName startAt endAt student { id email } tutor { id email }';

describe('Booking (e2e)', () => {
  let app: INestApplication;
  let gql: ReturnType<typeof gqlClient>;
  const tokens: Record<string, string> = {};
  const ids: Record<string, string> = {};

  const at = (days: number, hour: number) => {
    const date = new Date(Date.now() + days * 86_400_000);
    date.setUTCHours(hour, 0, 0, 0);
    return date.toISOString();
  };

  const code = (result: GqlResult) => result.errors?.[0].extensions.code;

  const create = (who: string, input: Record<string, unknown> = {}) =>
    gql(
      `mutation($i: CreateBookingInput!) { createBooking(createBookingInput: $i) { ${BOOKING} } }`,
      {
        i: {
          tutorId: ids.tutor1,
          subjectName: 'Cálculo I',
          startAt: at(3, 14),
          endAt: at(3, 15),
          ...input,
        },
      },
      tokens[who],
    );

  const act = (operation: string, id: string, who?: string) =>
    gql(
      `mutation($id: ID!) { ${operation}(id: $id) { id status } }`,
      { id },
      who ? tokens[who] : undefined,
    );

  const update = (id: string, input: Record<string, unknown>, who: string) =>
    gql(
      `mutation($id: ID!, $i: UpdateBookingInput!) { updateBooking(id: $id, updateBookingInput: $i) { ${BOOKING} } }`,
      { id, i: input },
      tokens[who],
    );

  const remove = (id: string, who: string) =>
    gql(
      `mutation($id: ID!) { deleteBooking(id: $id) { message } }`,
      { id },
      tokens[who],
    );

  beforeAll(async () => {
    app = await createTestApp();
    gql = gqlClient(app);

    const seed = await gql(
      `mutation($key: String!) { runSeed(key: $key) { message } }`,
      { key: process.env.SEED_KEY },
    );
    expect(seed.errors).toBeUndefined();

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
      const result = await gql(
        `mutation($i: Login!) { login(loginInput: $i) { id token } }`,
        { i: { email, password } },
      );
      tokens[who] = result.data.login.token;
      ids[who] = result.data.login.id;
    }
  });

  afterAll(async () => {
    await app.close();
  });

  it('requires a token', async () => {
    const result = await gql('{ myBookings { id } }');
    expect(code(result)).toBe('UNAUTHENTICATED');
    expect(result.errors?.[0].extensions.stacktrace).toBeUndefined();
  });

  it('only lets students create bookings', async () => {
    expect(code(await create('tutor2'))).toBe('FORBIDDEN');
  });

  it('validates input', async () => {
    const cases = [
      { subjectName: '   ' },
      { tutorId: 'no-es-uuid' },
      { startAt: at(-1, 14), endAt: at(-1, 15) },
      { startAt: at(3, 15), endAt: at(3, 14) },
      { tutorId: ids.luis },
    ];
    for (const input of cases) {
      expect(code(await create('ana', input))).toBe('BAD_REQUEST');
    }
    expect(code(await create('ana', { tutorId: MISSING_ID }))).toBe(
      'NOT_FOUND',
    );
    const badDate = await create('ana', { startAt: 'mañana' });
    expect(badDate.errors).toBeDefined();
  });

  it('creates a PENDING booking and rejects overlaps', async () => {
    const result = await create('ana');
    expect(result.errors).toBeUndefined();
    expect(result.data.createBooking).toMatchObject({
      status: 'PENDING',
      student: { email: 'ana@example.com' },
      tutor: { email: 'tutor1@example.com' },
    });
    ids.booking = result.data.createBooking.id;

    expect(code(await create('luis'))).toBe('CONFLICT');
    // Rango contiguo: no es cruce
    const next = await create('luis', { startAt: at(3, 15), endAt: at(3, 16) });
    expect(next.errors).toBeUndefined();
    ids.luisBooking = next.data.createBooking.id;
  });

  it('accepts only one of several simultaneous overlapping requests', async () => {
    // Varias rondas: la primera apenas abre las conexiones del pool
    for (const day of [9, 10, 11]) {
      const range = { startAt: at(day, 10), endAt: at(day, 11) };
      const results = await Promise.all(
        Array.from({ length: 10 }, () => create('ana', range)),
      );
      expect(results.filter((r) => !r.errors)).toHaveLength(1);
      expect(results.filter((r) => code(r) === 'CONFLICT')).toHaveLength(9);
    }
  });

  it('enforces ownership on reads', async () => {
    const query = `query($id: ID!) { booking(id: $id) { id } }`;
    for (const who of ['ana', 'tutor1', 'admin']) {
      const result = await gql(query, { id: ids.booking }, tokens[who]);
      expect(result.data.booking.id).toBe(ids.booking);
    }
    for (const who of ['luis', 'tutor2']) {
      expect(code(await gql(query, { id: ids.booking }, tokens[who]))).toBe(
        'FORBIDDEN',
      );
    }
    expect(code(await gql(query, { id: MISSING_ID }, tokens.ana))).toBe(
      'NOT_FOUND',
    );
    expect(code(await gql(query, { id: 'abc' }, tokens.ana))).toBe(
      'BAD_REQUEST',
    );
  });

  it('lists own bookings, filters them and reserves allBookings to admin', async () => {
    const query = `query($f: FilterBookingsInput) { myBookings(filter: $f) { id status student { id } tutor { id } } }`;
    const mine = await gql(query, {}, tokens.ana);
    expect(mine.data.myBookings.length).toBeGreaterThan(0);
    for (const booking of mine.data.myBookings) {
      expect([booking.student.id, booking.tutor.id]).toContain(ids.ana);
    }
    const none = await gql(query, { f: { status: 'COMPLETED' } }, tokens.ana);
    expect(none.data.myBookings).toEqual([]);
    const paged = await gql(query, { f: { limit: 1, skip: 1 } }, tokens.tutor1);
    expect(paged.data.myBookings).toHaveLength(1);

    const all = '{ allBookings { id } }';
    expect(code(await gql(all, {}, tokens.ana))).toBe('FORBIDDEN');
    const asAdmin = await gql(all, {}, tokens.admin);
    expect(asAdmin.data.allBookings).toHaveLength(5);
  });

  it('lets only the owner student or admin update a PENDING booking', async () => {
    const input = { subjectName: 'Álgebra Lineal' };
    expect(code(await update(ids.booking, input, 'luis'))).toBe('FORBIDDEN');
    expect(code(await update(ids.booking, input, 'tutor1'))).toBe('FORBIDDEN');
    expect(code(await update(ids.booking, {}, 'ana'))).toBe('BAD_REQUEST');
    expect(code(await update(ids.booking, { startAt: null }, 'ana'))).toBe(
      'BAD_REQUEST',
    );
    expect(
      code(
        await update(
          ids.booking,
          { startAt: at(3, 15), endAt: at(3, 16) },
          'ana',
        ),
      ),
    ).toBe('CONFLICT');

    // Se solapa consigo misma: no debe contar como cruce
    const moved = await update(ids.booking, input, 'ana');
    expect(moved.errors).toBeUndefined();
    expect(moved.data.updateBooking.subjectName).toBe('Álgebra Lineal');

    const changedTutor = await update(
      ids.booking,
      { tutorId: ids.tutor2 },
      'admin',
    );
    expect(changedTutor.data.updateBooking.tutor.id).toBe(ids.tutor2);
    await update(ids.booking, { tutorId: ids.tutor1 }, 'admin');
  });

  it('enforces the status flow', async () => {
    expect(code(await act('completeBooking', ids.booking, 'tutor1'))).toBe(
      'BAD_REQUEST',
    );
    expect(code(await act('confirmBooking', ids.booking, 'ana'))).toBe(
      'FORBIDDEN',
    );
    expect(code(await act('confirmBooking', ids.booking, 'tutor2'))).toBe(
      'FORBIDDEN',
    );

    const confirmed = await act('confirmBooking', ids.booking, 'tutor1');
    expect(confirmed.data.confirmBooking.status).toBe('CONFIRMED');
    expect(
      code(await update(ids.booking, { subjectName: 'Otra' }, 'ana')),
    ).toBe('BAD_REQUEST');
    expect(code(await remove(ids.booking, 'ana'))).toBe('BAD_REQUEST');

    const completed = await act('completeBooking', ids.booking, 'tutor1');
    expect(completed.data.completeBooking.status).toBe('COMPLETED');
    expect(code(await act('cancelBooking', ids.booking, 'ana'))).toBe(
      'BAD_REQUEST',
    );
    expect(code(await remove(ids.booking, 'ana'))).toBe('BAD_REQUEST');
  });

  it('cancels and deletes bookings', async () => {
    expect(code(await act('cancelBooking', ids.luisBooking, 'ana'))).toBe(
      'FORBIDDEN',
    );
    const cancelled = await act('cancelBooking', ids.luisBooking, 'tutor1');
    expect(cancelled.data.cancelBooking.status).toBe('CANCELLED');
    expect(code(await act('confirmBooking', ids.luisBooking, 'tutor1'))).toBe(
      'BAD_REQUEST',
    );

    expect(code(await remove(ids.luisBooking, 'ana'))).toBe('FORBIDDEN');
    const deleted = await remove(ids.luisBooking, 'luis');
    expect(deleted.errors).toBeUndefined();
    expect(code(await remove(ids.luisBooking, 'luis'))).toBe('NOT_FOUND');
    // El admin puede eliminar incluso una reserva completada
    expect((await remove(ids.booking, 'admin')).errors).toBeUndefined();
  });

  it('lets only the admin create and update users', async () => {
    const createUser = `mutation($i: CreateUserInput!) { createUser(createUserInput: $i) { id email roles isActive } }`;
    const input = {
      email: 'Nuevo@Example.com',
      password: 'Secreta123',
      fullName: 'Usuario Nuevo',
      roles: ['TUTOR'],
    };
    expect(code(await gql(createUser, { i: input }, tokens.ana))).toBe(
      'FORBIDDEN',
    );
    const created = await gql(createUser, { i: input }, tokens.admin);
    expect(created.data.createUser).toMatchObject({
      email: 'nuevo@example.com',
      roles: ['TUTOR'],
      isActive: true,
    });
    expect(code(await gql(createUser, { i: input }, tokens.admin))).toBe(
      'CONFLICT',
    );

    const id = created.data.createUser.id;
    const updateUser = `mutation($id: ID!, $i: UpdateUserInput!) { updateUser(id: $id, updateUserInput: $i) { fullName email isActive } }`;
    const renamed = await gql(
      updateUser,
      { id, i: { fullName: 'Renombrado' } },
      tokens.admin,
    );
    expect(renamed.data.updateUser.fullName).toBe('Renombrado');
    const failures: [Record<string, unknown>, string][] = [
      [{ email: 'ana@example.com' }, 'CONFLICT'],
      [{ email: null }, 'BAD_REQUEST'],
      [{}, 'BAD_REQUEST'],
    ];
    for (const [i, expected] of failures) {
      expect(code(await gql(updateUser, { id, i }, tokens.admin))).toBe(
        expected,
      );
    }
    expect(
      code(
        await gql(
          updateUser,
          { id: ids.admin, i: { isActive: false } },
          tokens.admin,
        ),
      ),
    ).toBe('BAD_REQUEST');

    // Cambiar la contraseña invalida el token anterior
    await gql(
      updateUser,
      { id: ids.luis, i: { password: 'OtraClave123' } },
      tokens.admin,
    );
    expect(code(await gql('{ me { id } }', {}, tokens.luis))).toBe(
      'UNAUTHENTICATED',
    );
  });
});
