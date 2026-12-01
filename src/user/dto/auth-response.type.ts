import { Field, ObjectType } from '@nestjs/graphql';
import { UserRole } from '../enums/user-role.enum.js';

@ObjectType()
export class AuthResponse {
  @Field(() => String)
  id: string;

  @Field(() => String)
  email: string;

  @Field(() => String)
  fullName: string;

  @Field(() => Boolean)
  isActive: boolean;

  @Field(() => [UserRole])
  roles: UserRole[];

  @Field(() => String)
  token: string;
}
