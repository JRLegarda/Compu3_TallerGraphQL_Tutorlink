import { ParseUUIDPipe } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { Auth } from '../user/decorators/auth.decorator.js';
import { GetUser } from '../user/decorators/get-user.decorator.js';
import { MessageResponse } from '../user/dto/message-response.type.js';
import { User } from '../user/entities/user.entity.js';
import { UserRole } from '../user/enums/user-role.enum.js';
import { BookingService } from './booking.service.js';
import { CreateBookingInput } from './dto/create-booking.input.js';
import { FilterBookingsInput } from './dto/filter-bookings.input.js';
import { UpdateBookingInput } from './dto/update-booking.input.js';
import { Booking } from './entities/booking.entity.js';

/** Argumento `id` validado como UUID, compartido por las operaciones. */
const IdArg = () => Args('id', { type: () => ID }, ParseUUIDPipe);

@Resolver(() => Booking)
export class BookingResolver {
  constructor(private readonly bookingService: BookingService) {}

  @Query(() => [Booking], {
    name: 'myBookings',
    description: 'Reservas donde participo como estudiante o tutor',
  })
  @Auth()
  myBookings(
    @GetUser() user: User,
    @Args('filter', { nullable: true }) filter?: FilterBookingsInput,
  ) {
    return this.bookingService.findMine(user, filter ?? {});
  }

  @Query(() => [Booking], {
    name: 'allBookings',
    description: 'Todas las reservas (solo admin)',
  })
  @Auth(UserRole.ADMIN)
  allBookings(
    @Args('filter', { nullable: true }) filter?: FilterBookingsInput,
  ) {
    return this.bookingService.findAll(filter ?? {});
  }

  @Query(() => Booking, { name: 'booking' })
  @Auth()
  booking(@IdArg() id: string, @GetUser() user: User) {
    return this.bookingService.findOne(id, user);
  }

  @Mutation(() => Booking, { name: 'createBooking' })
  @Auth(UserRole.STUDENT)
  createBooking(
    @Args('createBookingInput') input: CreateBookingInput,
    @GetUser() student: User,
  ) {
    return this.bookingService.create(student, input);
  }

  @Mutation(() => Booking, { name: 'updateBooking' })
  @Auth()
  updateBooking(
    @IdArg() id: string,
    @Args('updateBookingInput') input: UpdateBookingInput,
    @GetUser() user: User,
  ) {
    return this.bookingService.update(id, input, user);
  }

  @Mutation(() => Booking, { name: 'confirmBooking' })
  @Auth(UserRole.TUTOR, UserRole.ADMIN)
  confirmBooking(@IdArg() id: string, @GetUser() user: User) {
    return this.bookingService.confirm(id, user);
  }

  @Mutation(() => Booking, { name: 'cancelBooking' })
  @Auth()
  cancelBooking(@IdArg() id: string, @GetUser() user: User) {
    return this.bookingService.cancel(id, user);
  }

  @Mutation(() => Booking, { name: 'completeBooking' })
  @Auth(UserRole.TUTOR, UserRole.ADMIN)
  completeBooking(@IdArg() id: string, @GetUser() user: User) {
    return this.bookingService.complete(id, user);
  }

  @Mutation(() => MessageResponse, { name: 'deleteBooking' })
  @Auth()
  deleteBooking(@IdArg() id: string, @GetUser() user: User) {
    return this.bookingService.remove(id, user);
  }
}
