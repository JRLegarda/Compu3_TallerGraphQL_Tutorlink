import { Logger } from '@nestjs/common';
import type { GraphQLFormattedError } from 'graphql';

const logger = new Logger('GraphQL');

/** Códigos estables que el cliente puede usar en `errors[].extensions.code`. */
const CODE_BY_STATUS: Record<number, string> = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHENTICATED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  500: 'INTERNAL_SERVER_ERROR',
};

interface HttpErrorBody {
  statusCode?: number;
  message?: string | string[];
}

/**
 * Unifica la forma de los errores GraphQL:
 * - traduce las HttpException de Nest a un `code` y `status` coherentes,
 * - expone el detalle de class-validator en `extensions.details`,
 * - nunca devuelve stacktraces ni mensajes de errores inesperados.
 */
export function formatGraphQLError(
  formattedError: GraphQLFormattedError,
): GraphQLFormattedError {
  const { message, locations, path, extensions } = formattedError;
  const original = extensions?.originalError as HttpErrorBody | undefined;
  const status = original?.statusCode;

  if (status) {
    const details = Array.isArray(original?.message)
      ? original.message
      : undefined;

    return {
      message: details ? details.join('; ') : message,
      locations,
      path,
      extensions: {
        code: CODE_BY_STATUS[status] ?? 'INTERNAL_SERVER_ERROR',
        status,
        ...(details && { details }),
      },
    };
  }

  const code = (extensions?.code as string) ?? 'INTERNAL_SERVER_ERROR';

  // Errores no controlados (BD caída, bugs...): se registran y se ocultan
  if (code === 'INTERNAL_SERVER_ERROR') {
    logger.error(message);
    return {
      message: 'Internal server error',
      locations,
      path,
      extensions: { code, status: 500 },
    };
  }

  // Errores propios de GraphQL (sintaxis, campos inexistentes, tipos)
  return { message, locations, path, extensions: { code } };
}
