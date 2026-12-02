import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { GraphQLModule } from '@nestjs/graphql';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { join } from 'node:path';
import { AppResolver } from './app.resolver.js';
import { BookingModule } from './booking/booking.module.js';
import { formatGraphQLError } from './common/graphql/format-error.js';
import { ReviewModule } from './review/review.module.js';
import { SeedModule } from './seed/seed.module.js';
import { UserModule } from './user/user.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      // En producción no existe src/: el schema se genera solo en memoria
      autoSchemaFile:
        process.env.NODE_ENV === 'production'
          ? true
          : join(process.cwd(), 'src/schema.gql'),
      sortSchema: true,
      // Disponibles también en la nube para poder revisar el taller
      graphiql: true,
      introspection: true,
      context: ({ req }: { req: unknown }) => ({ req }),
      formatError: formatGraphQLError,
      includeStacktraceInErrorResponses: false,
    }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT ?? 5432),
      database: process.env.DB_NAME,
      username: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      autoLoadEntities: true,
      // Muchos PostgreSQL gestionados exigen TLS
      ssl:
        process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
      // Solo en desarrollo. En producción usar migraciones.
      synchronize: process.env.DB_SYNCHRONIZE === 'true',
    }),
    UserModule,
    BookingModule,
    ReviewModule,
    SeedModule,
  ],
  providers: [AppResolver],
})
export class AppModule {}

