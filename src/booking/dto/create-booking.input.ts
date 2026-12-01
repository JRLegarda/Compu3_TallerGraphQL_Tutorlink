import { Field, GraphQLISODateTime, ID, InputType } from '@nestjs/graphql';
import { Transform } from 'class-transformer';
import {
  IsDate,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

@InputType()
export class CreateBookingInput {
  @Field(() => ID, { description: 'Id de un usuario activo con rol tutor' })
  @IsUUID()
  tutorId: string;

  @Field(() => String)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  subjectName: string;

  @Field(() => GraphQLISODateTime)
  @IsDate()
  startAt: Date;

  @Field(() => GraphQLISODateTime)
  @IsDate()
  endAt: Date;
}
