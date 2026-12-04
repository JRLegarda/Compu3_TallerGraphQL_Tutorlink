import { describe, expect, it } from 'vitest';
import type { GraphQLFormattedError } from 'graphql';
import { formatGraphQLError } from './format-error.js';

const base = (
  message: string,
  extensions: Record<string, unknown>,
): GraphQLFormattedError => ({
  message,
  path: ['op'],
  locations: [{ line: 1, column: 1 }],
  extensions: extensions as GraphQLFormattedError['extensions'],
});

describe('formatGraphQLError', () => {
  it('maps an HTTP exception to a stable code and status', () => {
    const result = formatGraphQLError(
      base('Conflict', {
        originalError: { statusCode: 409, message: 'duplicado' },
      }),
    );
    expect(result.message).toBe('Conflict');
    expect(result.extensions).toEqual({ code: 'CONFLICT', status: 409 });
  });

  it('joins class-validator messages into details', () => {
    const result = formatGraphQLError(
      base('Bad Request Exception', {
        originalError: {
          statusCode: 400,
          message: ['email must be an email', 'password too short'],
        },
      }),
    );
    expect(result.message).toBe('email must be an email; password too short');
    expect(result.extensions).toMatchObject({
      code: 'BAD_REQUEST',
      details: ['email must be an email', 'password too short'],
    });
  });

  it('hides the message and stacktrace of unexpected errors', () => {
    const result = formatGraphQLError(
      base('connect ECONNREFUSED 10.0.0.5:5432', {
        code: 'INTERNAL_SERVER_ERROR',
        stacktrace: ['at secret (/app/dist/x.js:1:1)'],
      }),
    );
    expect(result.message).toBe('Internal server error');
    expect(result.extensions).toEqual({
      code: 'INTERNAL_SERVER_ERROR',
      status: 500,
    });
    expect(JSON.stringify(result)).not.toContain('stacktrace');
  });

  it('keeps GraphQL syntax and validation errors without a status', () => {
    const result = formatGraphQLError(
      base('Cannot query field "foo"', { code: 'GRAPHQL_VALIDATION_FAILED' }),
    );
    expect(result.message).toBe('Cannot query field "foo"');
    expect(result.extensions).toEqual({ code: 'GRAPHQL_VALIDATION_FAILED' });
  });
});
