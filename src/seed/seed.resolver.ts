import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { UnauthorizedException } from '@nestjs/common';
import { SeedResponse } from './dto/seed-response.type.js';
import { SeedService } from './seed.service.js';

@Resolver()
export class SeedResolver {
  constructor(private readonly seedService: SeedService) {}

  @Mutation(() => SeedResponse, {
    name: 'runSeed',
    description:
      'Destructive seed: clears users and loads admin + demo students/tutors. Requires SEED_KEY.',
  })
  runSeed(@Args('key') key: string) {
    if (!process.env.SEED_KEY || key !== process.env.SEED_KEY) {
      throw new UnauthorizedException('Invalid seed key');
    }
    return this.seedService.runSeed();
  }
}
