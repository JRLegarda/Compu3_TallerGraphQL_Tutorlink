import { Field, InputType } from '@nestjs/graphql';
import {
  IsBoolean,
  IsEmail,
  IsString,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';

// Los campos son opcionales, pero si se envían no pueden ser null
const isSent = (_: unknown, value: unknown) => value !== undefined;

@InputType()
export class UpdateUserInput {
  @Field(() => String, { nullable: true })
  @ValidateIf(isSent)
  @IsEmail()
  email?: string;

  @Field(() => String, { nullable: true })
  @ValidateIf(isSent)
  @IsString()
  @MinLength(8)
  @MaxLength(16)
  password?: string;

  @Field(() => String, { nullable: true })
  @ValidateIf(isSent)
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  fullName?: string;

  @Field(() => Boolean, {
    nullable: true,
    description: 'Permite reactivar usuarios',
  })
  @ValidateIf(isSent)
  @IsBoolean()
  isActive?: boolean;
}
