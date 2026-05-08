'use server';

import { and, desc, eq, sql } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { db } from '@/db';
import {
  activity_log,
  board_members,
  boards,
  cards,
  columns,
} from '@/db/schema';
import type { Board, BoardRole, Card, Column } from '@/db/schema';
import { requireOrgContext } from '@/lib/auth';
import { Forbidden, NotFound, runAction } from '@/lib/errors';
import { ok, type Result } from '@/lib/result';
import { boardSchemas } from '@/lib/validation';

const DEFAULT_COLUMNS: { name: string; position: number }[] = [
  { name: 'To Do', position: 1024 },
  { name: 'Doing', position: 2048 },
  { name: 'Done', position: 3072 },
];

// Reads filter by org_id AND board_members on every join, so direct-object-
// reference attacks return not_found instead of leaking foreign data.

export async function listBoards(): Promise<Result<Board[]>> {
  return runAction('boards.list', null, async () => {
    const ctx = await requireOrgContext();
    const rows = await db
      .select({ board: boards })
      .from(boards)
      .innerJoin(board_members, eq(board_members.board_id, boards.id))
      .where(
        and(
          eq(boards.org_id, ctx.orgId),
          eq(board_members.user_id, ctx.user.id),
        ),
      )
      .orderBy(desc(boards.updated_at));
    return ok(rows.map((r) => r.board));
  });
}

export async function getBoard(input: unknown): Promise<
  Result<{ board: Board; columns: Column[]; cards: Card[]; role: BoardRole }>
> {
  return runAction('boards.get', input, async () => {
    const { board_id } = boardSchemas.get.parse(input);
    const ctx = await requireOrgContext();

    const access = await db
      .select({ board: boards, role: board_members.role })
      .from(boards)
      .innerJoin(board_members, eq(board_members.board_id, boards.id))
      .where(
        and(
          eq(boards.id, board_id),
          eq(boards.org_id, ctx.orgId),
          eq(board_members.user_id, ctx.user.id),
        ),
      )
      .limit(1);

    const row = access[0];
    if (!row) throw NotFound('Board not found'); // 404 also masks 403

    const [boardCols, boardCards] = await Promise.all([
      db
        .select()
        .from(columns)
        .where(eq(columns.board_id, board_id))
        .orderBy(columns.position),
      db
        .select()
        .from(cards)
        .where(and(eq(cards.board_id, board_id), sql`${cards.archived_at} IS NULL`))
        .orderBy(cards.position),
    ]);

    return ok({
      board: row.board,
      columns: boardCols,
      cards: boardCards,
      role: row.role as BoardRole,
    });
  });
}

export async function createBoard(input: unknown): Promise<Result<Board>> {
  return runAction('boards.create', input, async () => {
    const { name } = boardSchemas.create.parse(input);
    const ctx = await requireOrgContext();

    // Single transaction: board + creator's admin membership + default columns
    // + activity row. All-or-nothing.
    const board = await db.transaction(async (tx) => {
      const [b] = await tx
        .insert(boards)
        .values({ org_id: ctx.orgId, name, created_by: ctx.user.id })
        .returning();

      await tx.insert(board_members).values({
        board_id: b.id,
        user_id: ctx.user.id,
        role: 'admin',
      });

      await tx.insert(columns).values(
        DEFAULT_COLUMNS.map((c) => ({
          board_id: b.id,
          name: c.name,
          position: c.position,
        })),
      );

      await tx.insert(activity_log).values({
        org_id: ctx.orgId,
        board_id: b.id,
        actor_id: ctx.user.id,
        verb: 'board.created',
        payload: JSON.stringify({ name }),
      });

      return b;
    });

    revalidatePath('/app');
    return ok(board);
  });
}

export async function renameBoard(input: unknown): Promise<Result<Board>> {
  return runAction('boards.rename', input, async () => {
    const { board_id, name } = boardSchemas.rename.parse(input);
    const ctx = await requireOrgContext();
    await assertBoardRole(ctx.user.id, ctx.orgId, board_id, ['admin']);

    const [updated] = await db
      .update(boards)
      .set({ name, updated_at: sql`now()` })
      .where(eq(boards.id, board_id))
      .returning();

    await db.insert(activity_log).values({
      org_id: ctx.orgId,
      board_id,
      actor_id: ctx.user.id,
      verb: 'board.renamed',
      payload: JSON.stringify({ name }),
    });

    revalidatePath('/app');
    revalidatePath(`/app/boards/${board_id}`);
    return ok(updated);
  });
}

export async function archiveBoard(input: unknown): Promise<Result<Board>> {
  return runAction('boards.archive', input, async () => {
    const { board_id } = boardSchemas.archive.parse(input);
    const ctx = await requireOrgContext();
    await assertBoardRole(ctx.user.id, ctx.orgId, board_id, ['admin']);

    const [updated] = await db
      .update(boards)
      .set({ archived_at: sql`now()`, updated_at: sql`now()` })
      .where(eq(boards.id, board_id))
      .returning();

    await db.insert(activity_log).values({
      org_id: ctx.orgId,
      board_id,
      actor_id: ctx.user.id,
      verb: 'board.archived',
    });

    revalidatePath('/app');
    return ok(updated);
  });
}

async function assertBoardRole(
  userId: string,
  orgId: string,
  boardId: string,
  allowed: BoardRole[],
): Promise<void> {
  const rows = await db
    .select({ role: board_members.role })
    .from(boards)
    .innerJoin(board_members, eq(board_members.board_id, boards.id))
    .where(
      and(
        eq(boards.id, boardId),
        eq(boards.org_id, orgId),
        eq(board_members.user_id, userId),
      ),
    )
    .limit(1);

  const role = rows[0]?.role as BoardRole | undefined;
  if (!role) throw NotFound('Board not found');
  if (!allowed.includes(role)) throw Forbidden('Insufficient role');
}
