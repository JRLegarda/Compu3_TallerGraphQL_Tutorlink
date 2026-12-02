import { Parent, ResolveField, Resolver } from '@nestjs/graphql';
import { Booking } from '../booking/entities/booking.entity.js';
import { Review } from './entities/review.entity.js';
import { ReviewService } from './review.service.js';

/**
 * Agrega `Booking.review` desde el módulo de reseñas, sin que bookings dependa
 * de él. Una reserva solo llega a sus participantes o al admin.
 */
@Resolver(() => Booking)
export class BookingReviewResolver {
  constructor(private readonly reviewService: ReviewService) {}

  @ResolveField('review', () => Review, { nullable: true })
  review(@Parent() booking: Booking) {
    return this.reviewService.findByBookingId(booking.id);
  }
}
