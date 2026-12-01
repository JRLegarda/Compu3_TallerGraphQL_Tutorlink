import { Field, InputType } from '@nestjs/graphql';
import { IsEnum, IsOptional } from 'class-validator';
import { PaginationInput } from '../../common/dto/pagination.input.js';
import { BookingStatus } from '../enums/booking-status.enum.js';

@InputType()
export class FilterBookingsInput extends PaginationInput {
  @Field(() => BookingStatus, { nullable: true })
  @IsOptional()
  @IsEnum(BookingStatus)
  status?: BookingStatus;
}
