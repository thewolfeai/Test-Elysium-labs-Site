'use server';

import { and, eq, sql } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { db } from '@/db';
import {
  activity_log,
  board_members,
  boards,
  cards,
  columns,
} from '@/db/schema';
import type { BoardRole, Card } from '@/db/schema';
import { requireOrgContext } from '@/lib/auth';
import { Forbidden, NotFound, runAction } from '@/lib/errors';
import { ok, type Result } from '@/lib/result';
import { cardSchemas } from '@/lib/validation';

// Card mutations require at least 'member' role on the board. Observers are read-only.
const WRITE_ROLES: BoardRole[] = ['admin', 'member'];

export async function createCard(input: unknown): Promise<Result<Card>> {
  return runAction('cards.create', input, async () => {
    const parsed = cardSchemas.create.parse(input);
    const ctx = await requireOrgContext();

    const created = await db.transaction(async (tx) => {
      // Board access + role + column-belongs-to-board, all in one query.
      // SELECT FOR UPDATE on the column row serializes position computation
      // against concurrent createCard calls on the same column.
      const access = await tx
        .select({ role: board_members.role, column_board: columns.board_id })
        .from(boards)
        .innerJoin(
          board_members,
          and(
            eq(board_members.board_id, boards.id),
            eq(board_members.user_id, ctx.user.id),
          ),
        )
        .innerJoin(columns, eq(columns.id, parsed.column_id))
        .where(and(eq(boards.id, parsed.board_id), eq(boards.org_id, ctx.orgId)))
        .for('update', { of: columns })
        .limit(1);

      const a = access[0];
      if (!a) throw NotFound('Board not found');
      if (a.column_board !== parsed.board_id) throw NotFound('Column not on board');
      if (!WRITE_ROLES.includes(a.role as BoardRole)) {
        throw Forbidden('Read-only role');
      }

      // Append at end of column: max(position)+1024 or 1024 if empty.
      // Computed inside the INSERT statement — no read-then-write race.
      const inserted = await tx
        .insert(cards)
        .values({
          board_id: parsed.board_id,
          column_id: parsed.column_id,
          title: parsed.title,
          description: parsed.description,
          created_by: ctx.user.id,
          position: sql`COALESCE((SELECT MAX(${cards.position}) FROM ${cards} WHERE ${cards.column_id} = ${parsed.column_id}), 0) + 1024`,
        })
        .returning();

      const card = inserted[0];

      await tx.insert(activity_log).values({
        org_id: ctx.orgId,
        board_id: parsed.board_id,
        card_id: card.id,
        actor_id: ctx.user.id,
        verb: 'card.created',
        payload: JSON.stringify({ title: parsed.title, column_id: parsed.column_id }),
      });

      return card;
    });

    revalidatePath(`/app/boards/${parsed.board_id}`);
    return ok(created);
  });
}

export async function moveCard(input: unknown): Promise<Result<Card>> {
  return runAction('cards.move', input, async () => {
    const parsed = cardSchemas.move.parse(input);
    const ctx = await requireOrgContext();

    const updated = await db.transaction(async (tx) => {
      const access = await tx
        .select({
          role: board_members.role,
          card_board: cards.board_id,
          target_board: columns.board_id,
        })
        .from(cards)
        .innerJoin(
          board_members,
          and(
            eq(board_members.board_id, cards.board_id),
            eq(board_members.user_id, ctx.user.id),
          ),
        )
        .innerJoin(boards, eq(boards.id, cards.board_id))
        .innerJoin(columns, eq(columns.id, parsed.column_id))
        .where(and(eq(cards.id, parsed.card_id), eq(boards.org_id, ctx.orgId)))
        .limit(1);

      const a = access[0];
      if (!a) throw NotFound('Card not found');
      if (a.target_board !== a.card_board) {
        throw Forbidden('Cross-board moves not allowed');
      }
      if (!WRITE_ROLES.includes(a.role as BoardRole)) {
        throw Forbidden('Read-only role');
      }

      const [u] = await tx
        .update(cards)
        .set({
          column_id: parsed.column_id,
          position: parsed.position,
          updated_at: sql`now()`,
        })
        .where(eq(cards.id, parsed.card_id))
        .returning();

      await tx.insert(activity_log).values({
        org_id: ctx.orgId,
        board_id: u.board_id,
        card_id: u.id,
        actor_id: ctx.user.id,
        verb: 'card.moved',
        payload: JSON.stringify({
          column_id: parsed.column_id,
          position: parsed.position,
        }),
      });

      return u;
    });

    revalidatePath(`/app/boards/${updated.board_id}`);
    return ok(updated);
  });
}

export async function updateCard(input: unknown): Promise<Result<Card>> {
  return runAction('cards.update', input, async () => {
    const parsed = cardSchemas.update.parse(input);
    const ctx = await requireOrgContext();

    const updated = await db.transaction(async (tx) => {
      const access = await tx
        .select({ role: board_members.role, board_id: cards.board_id })
        .from(cards)
        .innerJoin(boards, eq(boards.id, cards.board_id))
        .innerJoin(
          board_members,
          and(
            eq(board_members.board_id, cards.board_id),
            eq(board_members.user_id, ctx.user.id),
          ),
        )
        .where(and(eq(cards.id, parsed.card_id), eq(boards.org_id, ctx.orgId)))
        .limit(1);

      const a = access[0];
      if (!a) throw NotFound('Card not found');
      if (!WRITE_ROLES.includes(a.role as BoardRole)) {
        throw Forbidden('Read-only role');
      }

      const patch: Partial<{
        title: string;
        description: string | null;
        assignee_id: string | null;
        due_at: Date | null;
        labels: string[];
      }> = {};
      if (parsed.title !== undefined) patch.title = parsed.title;
      if (parsed.description !== undefined) patch.description = parsed.description;
      if (parsed.assignee_id !== undefined) patch.assignee_id = parsed.assignee_id;
      if (parsed.due_at !== undefined) patch.due_at = parsed.due_at as Date | null;
      if (parsed.labels !== undefined) patch.labels = parsed.labels;

      const [u] = await tx
        .update(cards)
        .set({ ...patch, updated_at: sql`now()` })
        .where(eq(cards.id, parsed.card_id))
        .returning();

      await tx.insert(activity_log).values({
        org_id: ctx.orgId,
        board_id: u.board_id,
        card_id: u.id,
        actor_id: ctx.user.id,
        verb: 'card.updated',
        payload: JSON.stringify(patch),
      });

      return u;
    });

    revalidatePath(`/app/boards/${updated.board_id}`);
    return ok(updated);
  });
}

export async function deleteCard(input: unknown): Promise<Result<{ id: string }>> {
  return runAction('cards.delete', input, async () => {
    const { card_id } = cardSchemas.remove.parse(input);
    const ctx = await requireOrgContext();

    const deleted = await db.transaction(async (tx) => {
      const access = await tx
        .select({ role: board_members.role, board_id: cards.board_id })
        .from(cards)
        .innerJoin(boards, eq(boards.id, cards.board_id))
        .innerJoin(
          board_members,
          and(
            eq(board_members.board_id, cards.board_id),
            eq(board_members.user_id, ctx.user.id),
          ),
        )
        .where(and(eq(cards.id, card_id), eq(boards.org_id, ctx.orgId)))
        .limit(1);

      const a = access[0];
      if (!a) throw NotFound('Card not found');
      if (!WRITE_ROLES.includes(a.role as BoardRole)) {
        throw Forbidden('Read-only role');
      }

      await tx.delete(cards).where(eq(cards.id, card_id));

      await tx.insert(activity_log).values({
        org_id: ctx.orgId,
        board_id: a.board_id,
        card_id,
        actor_id: ctx.user.id,
        verb: 'card.deleted',
      });

      return { id: card_id, board_id: a.board_id };
    });

    revalidatePath(`/app/boards/${deleted.board_id}`);
    return ok({ id: deleted.id });
  });
}
