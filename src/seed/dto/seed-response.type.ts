import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class SeedResponse {
  @Field(() => String)
  message: string;

  @Field(() => String)
  admin: string;

  @Field(() => Int)
  students: number;

  @Field(() => Int)
  tutors: number;
}
