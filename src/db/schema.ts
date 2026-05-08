import { sql } from 'drizzle-orm';
import {
  bigint,
  check,
  doublePrecision,
  index,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import type { InferInsertModel, InferSelectModel } from 'drizzle-orm';

// Mirror of Clerk users. Lazy-upserted on first server action call.
// Clerk remains canonical for email/name; this row exists so we can FK
// assignee_id, author_id, actor_id, etc.
export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    clerk_id: text('clerk_id').notNull(),
    email: text('email'),
    name: text('name'),
    avatar_url: text('avatar_url'),
    created_at: timestamp('created_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
    updated_at: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
  },
  (t) => [uniqueIndex('users_clerk_id_idx').on(t.clerk_id)],
);

export const boards = pgTable(
  'boards',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    org_id: text('org_id').notNull(), // Clerk Organization id — studio tenant
    name: text('name').notNull(),
    created_by: uuid('created_by')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    archived_at: timestamp('archived_at', { withTimezone: true }),
    created_at: timestamp('created_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
    updated_at: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
  },
  (t) => [index('boards_org_id_idx').on(t.org_id)],
);

// Per-board membership + role. Spec §3.2: admin / member / observer.
// Org-level roles come from Clerk and gate org admin paths;
// board-level roles gate per-board read/write.
export const board_members = pgTable(
  'board_members',
  {
    board_id: uuid('board_id')
      .notNull()
      .references(() => boards.id, { onDelete: 'cascade' }),
    user_id: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: text('role').notNull(),
    created_at: timestamp('created_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
  },
  (t) => [
    primaryKey({ columns: [t.board_id, t.user_id] }),
    check(
      'board_members_role_check',
      sql`${t.role} IN ('admin','member','observer')`,
    ),
    index('board_members_user_id_idx').on(t.user_id),
  ],
);

// Configurable per-board columns. Spec §3.1: configurable per board, v2 custom types.
export const columns = pgTable(
  'columns',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    board_id: uuid('board_id')
      .notNull()
      .references(() => boards.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    position: doublePrecision('position').notNull(),
    created_at: timestamp('created_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
  },
  (t) => [index('columns_board_id_position_idx').on(t.board_id, t.position)],
);

// doublePrecision (float8) gives ~15-17 digits of precision — safe under
// fractional-index reordering for v1. If we hit precision floor in practice,
// a rebalance routine compacts positions to evenly-spaced integers.
export const cards = pgTable(
  'cards',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    board_id: uuid('board_id')
      .notNull()
      .references(() => boards.id, { onDelete: 'cascade' }),
    column_id: uuid('column_id')
      .notNull()
      .references(() => columns.id, { onDelete: 'cascade' }),
    position: doublePrecision('position').notNull(),
    title: text('title').notNull(),
    description: text('description'),
    assignee_id: uuid('assignee_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    due_at: timestamp('due_at', { withTimezone: true }),
    labels: text('labels').array().notNull().default(sql`ARRAY[]::text[]`),
    created_by: uuid('created_by')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    archived_at: timestamp('archived_at', { withTimezone: true }),
    created_at: timestamp('created_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
    updated_at: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
  },
  (t) => [
    index('cards_column_id_position_idx').on(t.column_id, t.position),
    index('cards_board_id_idx').on(t.board_id),
    index('cards_assignee_id_idx').on(t.assignee_id),
  ],
);

// Phase-7 tables: schemas in now to avoid migration churn when Liveblocks/Blob
// land. No server actions for these yet.
export const card_comments = pgTable(
  'card_comments',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    card_id: uuid('card_id')
      .notNull()
      .references(() => cards.id, { onDelete: 'cascade' }),
    author_id: uuid('author_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    body: text('body').notNull(),
    created_at: timestamp('created_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
    updated_at: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
  },
  (t) => [index('card_comments_card_id_idx').on(t.card_id)],
);

export const card_attachments = pgTable(
  'card_attachments',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    card_id: uuid('card_id')
      .notNull()
      .references(() => cards.id, { onDelete: 'cascade' }),
    blob_url: text('blob_url').notNull(),
    filename: text('filename').notNull(),
    mime: text('mime').notNull(),
    size_bytes: bigint('size_bytes', { mode: 'number' }).notNull(),
    uploaded_by: uuid('uploaded_by')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    created_at: timestamp('created_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
  },
  (t) => [index('card_attachments_card_id_idx').on(t.card_id)],
);

// Append-only. v1 DoD: "Activity log records every state change."
// payload kept as text for now; promote to jsonb when we need to query inside it.
export const activity_log = pgTable(
  'activity_log',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    org_id: text('org_id').notNull(),
    board_id: uuid('board_id').references(() => boards.id, {
      onDelete: 'cascade',
    }),
    card_id: uuid('card_id').references(() => cards.id, { onDelete: 'cascade' }),
    actor_id: uuid('actor_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    verb: text('verb').notNull(),
    payload: text('payload'),
    created_at: timestamp('created_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
  },
  (t) => [
    index('activity_log_board_id_created_at_idx').on(t.board_id, t.created_at),
    index('activity_log_org_id_created_at_idx').on(t.org_id, t.created_at),
  ],
);

export type User = InferSelectModel<typeof users>;
export type NewUser = InferInsertModel<typeof users>;
export type Board = InferSelectModel<typeof boards>;
export type NewBoard = InferInsertModel<typeof boards>;
export type BoardMember = InferSelectModel<typeof board_members>;
export type NewBoardMember = InferInsertModel<typeof board_members>;
export type Column = InferSelectModel<typeof columns>;
export type NewColumn = InferInsertModel<typeof columns>;
export type Card = InferSelectModel<typeof cards>;
export type NewCard = InferInsertModel<typeof cards>;
export type CardComment = InferSelectModel<typeof card_comments>;
export type CardAttachment = InferSelectModel<typeof card_attachments>;
export type ActivityLog = InferSelectModel<typeof activity_log>;
export type BoardRole = 'admin' | 'member' | 'observer';
