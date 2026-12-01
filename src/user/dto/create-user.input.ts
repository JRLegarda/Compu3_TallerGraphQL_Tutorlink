import { Field, InputType } from '@nestjs/graphql';
import {
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsEnum,
  ValidateIf,
} from 'class-validator';
import { UserRole } from '../enums/user-role.enum.js';
import { Register } from './register.input.js';

/** Alta de usuarios por parte del admin: igual al registro, pero con roles. */
@InputType()
export class CreateUserInput extends Register {
  @Field(() => [UserRole], { nullable: true })
  @ValidateIf((_, value) => value !== undefined)
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @IsEnum(UserRole, { each: true })
  roles?: UserRole[];
}
