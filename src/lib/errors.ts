import { fail, type Failure } from './result';
import { flattenZodError } from './validation';
import { log, serializeError } from './logger';
import { z } from 'zod';

// Wraps a server-action body. Handles Zod validation failures, known
// AppError thrown errors, and unknown errors (logged + masked as 'internal').
//
// Usage:
//   export async function createBoard(input: unknown) {
//     return runAction('boards.create', input, async () => {
//       const data = boardSchemas.create.parse(input);
//       ...
//       return ok(board);
//     });
//   }

export class AppError extends Error {
  constructor(
    public code: 'unauthorized' | 'no_organization' | 'forbidden' | 'not_found' | 'conflict',
    message: string,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const Unauthorized = (msg = 'Sign in required') =>
  new AppError('unauthorized', msg);
export const NoOrganization = (msg = 'Active organization required') =>
  new AppError('no_organization', msg);
export const Forbidden = (msg = 'Not allowed') => new AppError('forbidden', msg);
export const NotFound = (msg = 'Not found') => new AppError('not_found', msg);
export const Conflict = (msg = 'Conflict') => new AppError('conflict', msg);

export async function runAction<T>(
  action: string,
  args: unknown,
  body: () => Promise<{ ok: true; data: T } | Failure>,
): Promise<{ ok: true; data: T } | Failure> {
  const start = Date.now();
  try {
    const result = await body();
    log.info('action', {
      action,
      outcome: result.ok ? 'ok' : 'failure',
      code: result.ok ? undefined : result.code,
      duration_ms: Date.now() - start,
    });
    return result;
  } catch (err) {
    const duration_ms = Date.now() - start;

    if (err instanceof z.ZodError) {
      log.warn('action_validation_failed', {
        action,
        duration_ms,
        args: redactArgs(args),
      });
      return fail('validation', 'Invalid input', flattenZodError(err));
    }

    if (err instanceof AppError) {
      log.warn('action_app_error', {
        action,
        code: err.code,
        duration_ms,
      });
      return fail(err.code, err.message);
    }

    log.error('action_unhandled', {
      action,
      duration_ms,
      args: redactArgs(args),
      error: serializeError(err),
    });
    return fail('internal', 'Something went wrong');
  }
}

// Strip obviously-sensitive fields. Today our actions don't carry secrets,
// but this exists so we never accidentally log a token if one is added.
function redactArgs(args: unknown): unknown {
  if (!args || typeof args !== 'object') return args;
  const SENSITIVE = new Set(['password', 'token', 'secret', 'authorization']);
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(args as Record<string, unknown>)) {
    out[k] = SENSITIVE.has(k.toLowerCase()) ? '[REDACTED]' : v;
  }
  return out;
}
