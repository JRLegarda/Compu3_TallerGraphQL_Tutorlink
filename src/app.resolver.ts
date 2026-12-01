import { Query, Resolver } from '@nestjs/graphql';

@Resolver()
export class AppResolver {
  @Query(() => String, {
    name: 'health',
    description: 'Liveness check for the GraphQL API',
  })
  health(): string {
    return 'ok';
  }
}
