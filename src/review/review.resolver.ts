import { ParseUUIDPipe } from '@nestjs/common';
import {
  Args,
  ID,
  Mutation,
  Parent,
  Query,
  ResolveField,
  Resolver,
} from '@nestjs/graphql';
import { Booking } from '../booking/entities/booking.entity.js';
import { PaginationInput } from '../common/dto/pagination.input.js';
import { Auth } from '../user/decorators/auth.decorator.js';
import { GetUser } from '../user/decorators/get-user.decorator.js';
import { MessageResponse } from '../user/dto/message-response.type.js';
import { User } from '../user/entities/user.entity.js';
import { UserRole } from '../user/enums/user-role.enum.js';
import { CreateReviewInput } from './dto/create-review.input.js';
import { TutorReviews } from './dto/tutor-reviews.type.js';
import { UpdateReviewInput } from './dto/update-review.input.js';
import { Review } from './entities/review.entity.js';
import { ReviewService } from './review.service.js';

const IdArg = (name = 'id') => Args(name, { type: () => ID }, ParseUUIDPipe);

@Resolver(() => Review)
export class ReviewResolver {
  constructor(private readonly reviewService: ReviewService) {}

  @Query(() => Review, { name: 'review' })
  @Auth()
  review(@IdArg() id: string) {
    return this.reviewService.findOne(id);
  }

  @Query(() => [Review], {
    name: 'myReviews',
    description: 'Reseñas que escribí o recibí como tutor',
  })
  @Auth()
  myReviews(
    @GetUser() user: User,
    @Args('paginationInput', { nullable: true }) pagination?: PaginationInput,
  ) {
    return this.reviewService.findMine(user, pagination ?? {});
  }

  @Query(() => [Review], {
    name: 'allReviews',
    description: 'Todas las reseñas (solo admin)',
  })
  @Auth(UserRole.ADMIN)
  allReviews(
    @Args('paginationInput', { nullable: true }) pagination?: PaginationInput,
  ) {
    return this.reviewService.findAll(pagination ?? {});
  }

  @Query(() => Review, {
    name: 'reviewByBooking',
    nullable: true,
    description: 'Reseña de una reserva (participantes o admin)',
  })
  @Auth()
  reviewByBooking(
    @IdArg('bookingId') bookingId: string,
    @GetUser() user: User,
  ) {
    return this.reviewService.findForBooking(bookingId, user);
  }

  @Query(() => TutorReviews, {
    name: 'tutorReviews',
    description: 'Reseñas y promedio de un tutor',
  })
  @Auth()
  tutorReviews(
    @IdArg('tutorId') tutorId: string,
    @Args('paginationInput', { nullable: true }) pagination?: PaginationInput,
  ) {
    return this.reviewService.findByTutor(tutorId, pagination ?? {});
  }

  @Mutation(() => Review, { name: 'createReview' })
  @Auth(UserRole.STUDENT)
  createReview(
    @Args('createReviewInput') input: CreateReviewInput,
    @GetUser() student: User,
  ) {
    return this.reviewService.create(student, input);
  }

  @Mutation(() => Review, { name: 'updateReview' })
  @Auth()
  updateReview(
    @IdArg() id: string,
    @Args('updateReviewInput') input: UpdateReviewInput,
    @GetUser() user: User,
  ) {
    return this.reviewService.update(id, input, user);
  }

  @Mutation(() => MessageResponse, { name: 'deleteReview' })
  @Auth()
  deleteReview(@IdArg() id: string, @GetUser() user: User) {
    return this.reviewService.remove(id, user);
  }

  /**
   * Las reseñas son visibles para cualquier autenticado, pero la reserva es
   * privada: solo la ven sus participantes y el admin; para el resto es null.
   * El usuario ya viene autenticado por el @Auth() de la operación raíz.
   */
  @ResolveField('booking', () => Booking, { nullable: true })
  booking(@Parent() review: Review, @GetUser() user: User) {
    const allowed =
      user.roles.includes(UserRole.ADMIN) ||
      [review.booking.student.id, review.booking.tutor.id].includes(user.id);
    return allowed ? review.booking : null;
  }
}
