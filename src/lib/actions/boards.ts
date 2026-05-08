'use server';

import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/db';
import { boards, cards } from '@/db/schema';
import type { Board, Card } from '@/db/schema';

function requireAuth(): Promise<string> {
  return auth().then(({ userId }) => {
    if (!userId) {
      throw new Error('Unauthorized');
    }
    return userId;
  });
}

export async function listBoards(): Promise<Board[]> {
  const userId = await requireAuth();
  return db
    .select()
    .from(boards)
    .where(eq(boards.owner_clerk_id, userId));
}

export async function getBoard(
  boardId: string,
): Promise<{ board: Board; cards: Card[] } | null> {
  const userId = await requireAuth();

  const boardRows = await db
    .select()
    .from(boards)
    .where(eq(boards.id, boardId));

  const board = boardRows[0];
  if (!board || board.owner_clerk_id !== userId) {
    return null;
  }

  const cardRows = await db
    .select()
    .from(cards)
    .where(eq(cards.board_id, boardId));

  return { board, cards: cardRows };
}

export async function createBoard(name: string): Promise<Board> {
  const userId = await requireAuth();

  const inserted = await db
    .insert(boards)
    .values({ name, owner_clerk_id: userId })
    .returning();

  revalidatePath('/app');
  return inserted[0];
}
