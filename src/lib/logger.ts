// Structured logging to stdout. Vercel Observability ingests these as JSON.
// Spec §11.5: "Loud failures are cheaper than quiet ones." Every server action
// emits one log line with the outcome.

type Level = 'info' | 'warn' | 'error';

type LogPayload = {
  action?: string;
  org_id?: string;
  user_id?: string;
  outcome?: 'ok' | 'failure';
  code?: string;
  duration_ms?: number;
  args?: unknown;
  error?: { name: string; message: string; stack?: string };
  [key: string]: unknown;
};

function emit(level: Level, msg: string, payload: LogPayload) {
  const line = JSON.stringify({
    ts: new Date().toISOString(),
    level,
    msg,
    ...payload,
  });
  if (level === 'error') console.error(line);
  else if (level === 'warn') console.warn(line);
  else console.log(line);
}

export const log = {
  info: (msg: string, payload: LogPayload = {}) => emit('info', msg, payload),
  warn: (msg: string, payload: LogPayload = {}) => emit('warn', msg, payload),
  error: (msg: string, payload: LogPayload = {}) => emit('error', msg, payload),
};

export function serializeError(err: unknown): { name: string; message: string; stack?: string } {
  if (err instanceof Error) {
    return { name: err.name, message: err.message, stack: err.stack };
  }
  return { name: 'UnknownError', message: String(err) };
}
