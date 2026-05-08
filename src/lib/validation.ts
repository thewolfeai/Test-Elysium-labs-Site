import { z } from 'zod';

// Centralized Zod schemas for every server-action input.
// Tight bounds on every string. Tight finite-number checks on every numeric.
// Reject loudly. No silent coercions.

const uuid = z.string().uuid();
const orgId = z.string().min(1).max(128);

export const boardSchemas = {
  create: z.object({
    name: z.string().trim().min(1, 'Name required').max(120),
  }),
  rename: z.object({
    board_id: uuid,
    name: z.string().trim().min(1).max(120),
  }),
  archive: z.object({ board_id: uuid }),
  get: z.object({ board_id: uuid }),
};

export const columnSchemas = {
  create: z.object({
    board_id: uuid,
    name: z.string().trim().min(1).max(60),
    position: z.number().finite().nonnegative().optional(),
  }),
  rename: z.object({
    column_id: uuid,
    name: z.string().trim().min(1).max(60),
  }),
  move: z.object({
    column_id: uuid,
    position: z.number().finite().nonnegative(),
  }),
  remove: z.object({ column_id: uuid }),
};

export const cardSchemas = {
  create: z.object({
    board_id: uuid,
    column_id: uuid,
    title: z.string().trim().min(1).max(280),
    description: z.string().max(20_000).optional(),
  }),
  move: z.object({
    card_id: uuid,
    column_id: uuid,
    position: z.number().finite().nonnegative(),
  }),
  update: z.object({
    card_id: uuid,
    title: z.string().trim().min(1).max(280).optional(),
    description: z.string().max(20_000).nullable().optional(),
    assignee_id: uuid.nullable().optional(),
    due_at: z
      .string()
      .datetime()
      .nullable()
      .optional()
      .transform((v) => (v ? new Date(v) : v)),
    labels: z.array(z.string().min(1).max(40)).max(20).optional(),
  }),
  remove: z.object({ card_id: uuid }),
};

export const orgIdSchema = orgId;

// Helper: turn a ZodError into the { fields } shape Result.fail expects.
export function flattenZodError(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of err.issues) {
    const path = issue.path.join('.') || '_';
    if (!out[path]) out[path] = issue.message;
  }
  return out;
}
