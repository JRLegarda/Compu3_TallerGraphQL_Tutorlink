import { Field, GraphQLISODateTime, ID, InputType } from '@nestjs/graphql';
import { Transform } from 'class-transformer';
import {
  IsDate,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';

// Los campos son opcionales, pero si se envían no pueden ser null
const isSent = (_: unknown, value: unknown) => value !== undefined;

@InputType()
export class UpdateBookingInput {
  @Field(() => ID, { nullable: true })
  @ValidateIf(isSent)
  @IsUUID()
  tutorId?: string;

  @Field(() => String, { nullable: true })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @ValidateIf(isSent)
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  subjectName?: string;

  @Field(() => GraphQLISODateTime, { nullable: true })
  @ValidateIf(isSent)
  @IsDate()
  startAt?: Date;

  @Field(() => GraphQLISODateTime, { nullable: true })
  @ValidateIf(isSent)
  @IsDate()
  endAt?: Date;
}
