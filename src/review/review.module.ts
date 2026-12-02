import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BookingModule } from '../booking/booking.module.js';
import { UserModule } from '../user/user.module.js';
import { BookingReviewResolver } from './booking-review.resolver.js';
import { Review } from './entities/review.entity.js';
import { ReviewResolver } from './review.resolver.js';
import { ReviewService } from './review.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Review]), BookingModule, UserModule],
  providers: [ReviewResolver, BookingReviewResolver, ReviewService],
})
export class ReviewModule {}
