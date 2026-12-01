import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity.js';
import { GraphQlAuthGuard } from './guards/graph-auth.guard.js';
import { UserRoleGuard } from './guards/user-role.guard.js';
import { JwtStrategy } from './strategies/jwt.strategy.js';
import { UserResolver } from './user.resolver.js';
import { UserService } from './user.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([User]),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const secret = configService.get<string>('JWT_SECRET');
        if (!secret) {
          throw new Error('JWT_SECRET is not set');
        }

        return {
          secret,
          signOptions: {
            expiresIn: configService.get('JWT_EXPIRES_IN') ?? '1h',
          },
        };
      },
    }),
  ],
  providers: [
    UserResolver,
    UserService,
    JwtStrategy,
    UserRoleGuard,
    GraphQlAuthGuard,
  ],
  exports: [
    TypeOrmModule,
    PassportModule,
    JwtModule,
    JwtStrategy,
    UserRoleGuard,
    GraphQlAuthGuard,
    UserService,
  ],
})
export class UserModule {}

