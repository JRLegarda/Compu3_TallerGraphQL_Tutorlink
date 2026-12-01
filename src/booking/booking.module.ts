import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserModule } from '../user/user.module.js';
import { BookingResolver } from './booking.resolver.js';
import { BookingService } from './booking.service.js';
import { Booking } from './entities/booking.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Booking]), UserModule],
  providers: [BookingResolver, BookingService],
  exports: [TypeOrmModule, BookingService],
})
export class BookingModule {}
