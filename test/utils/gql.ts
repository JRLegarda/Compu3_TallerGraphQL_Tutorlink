import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module.js';

export interface GqlError {
  message: string;
  extensions: { code: string; status?: number; stacktrace?: unknown };
}

export interface GqlResult {
  data?: any;
  errors?: GqlError[];
}

/** Levanta la app con la misma configuración de validación que main.ts. */
export async function createTestApp() {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = moduleRef.createNestApplication();
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );
  await app.init();
  return app;
}

export function gqlClient(app: INestApplication) {
  return async (
    query: string,
    variables: Record<string, unknown> = {},
    token?: string,
  ): Promise<GqlResult> => {
    const call = request(app.getHttpServer()).post('/graphql');
    if (token) call.set('Authorization', `Bearer ${token}`);
    const response = await call.send({ query, variables });
    return response.body as GqlResult;
  };
}
