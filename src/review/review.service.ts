import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, QueryFailedError, Repository } from 'typeorm';
import { BookingService } from '../booking/booking.service.js';
import { BookingStatus } from '../booking/enums/booking-status.enum.js';
import { PaginationInput } from '../common/dto/pagination.input.js';
import { User } from '../user/entities/user.entity.js';
import { UserRole } from '../user/enums/user-role.enum.js';
import { UserService } from '../user/user.service.js';
import { CreateReviewInput } from './dto/create-review.input.js';
import { UpdateReviewInput } from './dto/update-review.input.js';
import { Review } from './entities/review.entity.js';

/** Código de PostgreSQL para violación de índice único. */
const UNIQUE_VIOLATION = '23505';
const DUPLICATED_MESSAGE = 'This booking already has a review';

@Injectable()
export class ReviewService {
  constructor(
    @InjectRepository(Review)
    private readonly reviewRepository: Repository<Review>,
    private readonly bookingService: BookingService,
    private readonly userService: UserService,
  ) {}

  /** Solo el estudiante dueño, sobre una reserva COMPLETED y una sola vez. */
  async create(
    student: User,
    { bookingId, rating, comment }: CreateReviewInput,
  ) {
    // Lanza NotFound si no existe y Forbidden si el usuario es ajeno
    const booking = await this.bookingService.findOne(bookingId, student);

    if (booking.student.id !== student.id) {
      throw new ForbiddenException('You can only review your own bookings');
    }
    if (booking.status !== BookingStatus.COMPLETED) {
      throw new BadRequestException('Only COMPLETED bookings can be reviewed');
    }
    if (await this.findByBookingId(bookingId)) {
      throw new ConflictException(DUPLICATED_MESSAGE);
    }

    try {
      const { id } = await this.reviewRepository.save(
        this.reviewRepository.create({ rating, comment, booking, student }),
      );
      return await this.findOne(id);
    } catch (error) {
      // Dos peticiones simultáneas: la segunda choca con el índice único
      if (this.isUniqueViolation(error)) {
        throw new ConflictException(DUPLICATED_MESSAGE);
      }
      throw error;
    }
  }

  async findOne(id: string) {
    const review = await this.reviewRepository.findOne({ where: { id } });
    if (!review) throw new NotFoundException(`Review with id ${id} not found`);
    return review;
  }

  findByBookingId(bookingId: string) {
    return this.reviewRepository.findOne({
      where: { booking: { id: bookingId } },
    });
  }

  /** Reseña de una reserva, visible para sus participantes y el admin. */
  async findForBooking(bookingId: string, user: User) {
    await this.bookingService.findOne(bookingId, user);
    return this.findByBookingId(bookingId);
  }

  /** Reseñas que escribí o que recibí como tutor. */
  findMine(user: User, pagination: PaginationInput) {
    return this.findMany(
      [{ student: { id: user.id } }, { booking: { tutor: { id: user.id } } }],
      pagination,
    );
  }

  findAll(pagination: PaginationInput) {
    return this.findMany({}, pagination);
  }

  async findByTutor(tutorId: string, pagination: PaginationInput) {
    // Valida el UUID y que el usuario exista
    await this.userService.findOne(tutorId);

    const [reviews, stats] = await Promise.all([
      this.findMany({ booking: { tutor: { id: tutorId } } }, pagination),
      this.reviewRepository
        .createQueryBuilder('review')
        .innerJoin('review.booking', 'booking')
        .innerJoin('booking.tutor', 'tutor')
        .where('tutor.id = :tutorId', { tutorId })
        .select('COUNT(review.id)', 'count')
        .addSelect('AVG(review.rating)', 'average')
        .getRawOne<{ count: string; average: string | null }>(),
    ]);

    return {
      reviews,
      count: Number(stats?.count ?? 0),
      average: Number(stats?.average ?? 0),
    };
  }

  async update(id: string, { rating, comment }: UpdateReviewInput, user: User) {
    if (rating === undefined && comment === undefined) {
      throw new BadRequestException('Send at least one field to update');
    }

    const review = await this.findOne(id);
    this.assertAuthor(review, user);

    await this.reviewRepository.update(id, {
      ...(rating !== undefined && { rating }),
      ...(comment !== undefined && { comment }),
    });
    return this.findOne(id);
  }

  async remove(id: string, user: User) {
    const review = await this.findOne(id);
    this.assertAuthor(review, user);
    await this.reviewRepository.delete(id);
    return { message: `Review ${id} deleted` };
  }

  private findMany(
    where: FindOptionsWhere<Review> | FindOptionsWhere<Review>[],
    { limit = 10, skip = 0 }: PaginationInput,
  ) {
    return this.reviewRepository.find({
      where,
      take: limit,
      skip,
      order: { createdAt: 'DESC' },
    });
  }

  private assertAuthor(review: Review, user: User) {
    const isAdmin = user.roles.includes(UserRole.ADMIN);
    if (review.student.id !== user.id && !isAdmin) {
      throw new ForbiddenException(
        'Only the author of this review can do this',
      );
    }
  }

  private isUniqueViolation(error: unknown) {
    return (
      error instanceof QueryFailedError &&
      (error.driverError as { code?: string }).code === UNIQUE_VIOLATION
    );
  }
}
