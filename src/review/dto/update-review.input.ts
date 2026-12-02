import { Field, InputType, Int } from '@nestjs/graphql';
import { Transform } from 'class-transformer';
import {
  IsInt,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';

// Los campos son opcionales, pero si se envían no pueden ser null
const isSent = (_: unknown, value: unknown) => value !== undefined;

/** La reserva de una reseña no se puede cambiar: solo nota y comentario. */
@InputType()
export class UpdateReviewInput {
  @Field(() => Int, { nullable: true })
  @ValidateIf(isSent)
  @IsInt()
  @Min(1)
  @Max(5)
  rating?: number;

  @Field(() => String, { nullable: true })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @ValidateIf(isSent)
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  comment?: string;
}
