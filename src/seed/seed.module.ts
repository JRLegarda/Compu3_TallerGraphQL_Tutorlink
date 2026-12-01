import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../user/entities/user.entity.js';
import { UserModule } from '../user/user.module.js';
import { SeedResolver } from './seed.resolver.js';
import { SeedService } from './seed.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([User]), UserModule],
  providers: [SeedService, SeedResolver],
})
export class SeedModule {}
