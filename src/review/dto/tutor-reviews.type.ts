import { Field, Float, Int, ObjectType } from '@nestjs/graphql';
import { Review } from '../entities/review.entity.js';

@ObjectType({ description: 'Reputación de un tutor' })
export class TutorReviews {
  @Field(() => Float, { description: 'Promedio sobre todas sus reseñas' })
  average: number;

  @Field(() => Int, { description: 'Total de reseñas (sin paginar)' })
  count: number;

  @Field(() => [Review], {
    description: 'Página solicitada, recientes primero',
  })
  reviews: Review[];
}
