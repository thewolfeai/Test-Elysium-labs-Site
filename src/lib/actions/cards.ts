'use server';

import { and, eq, max, sql } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/db';
import { boards, cards } from '@/db/schema';
import type { Card } from '@/db/schema';

/**
 * Verifies the card's board is owned by the current user and returns the card.
 * Throws if unauthorized or the card/board is not found.
 */
async function requireCardOwnership(cardId: string): Promise<Card> {
  const { userId } = await auth();
  if (!userId) throw new Error('Unauthorized');

  const rows = await db
    .select({ card: cards, owner_clerk_id: boards.owner_clerk_id })
    .from(cards)
    .innerJoin(boards, eq(cards.board_id, boards.id))
    .where(eq(cards.id, cardId));

  const row = rows[0];
  if (!row) throw new Error('Card not found');
  if (row.owner_clerk_id !== userId) throw new Error('Unauthorized');

  return row.card;
}

export async function createCard(input: {
  board_id: string;
  column: 'todo' | 'doing' | 'done';
  title: string;
}): Promise<Card> {
  const { userId } = await auth();
  if (!userId) throw new Error('Unauthorized');

  // Verify board ownership
  const boardRows = await db
    .select()
    .from(boards)
    .where(eq(boards.id, input.board_id));
  const board = boardRows[0];
  if (!board || board.owner_clerk_id !== userId) throw new Error('Unauthorized');

  // Compute position: max position in target column + 1024, or 1024 if empty
  const maxResult = await db
    .select({ maxPos: max(cards.position) })
    .from(cards)
    .where(and(eq(cards.board_id, input.board_id), eq(cards.column, input.column)));

  const maxPos = maxResult[0]?.maxPos ?? null;
  const position = maxPos !== null ? maxPos + 1024 : 1024;

  const inserted = await db
    .insert(cards)
    .values({
      board_id: input.board_id,
      column: input.column,
      position,
      title: input.title,
    })
    .returning();

  revalidatePath('/app');
  return inserted[0];
}

export async function moveCard(input: {
  card_id: string;
  column: 'todo' | 'doing' | 'done';
  position: number;
}): Promise<Card> {
  await requireCardOwnership(input.card_id);

  const updated = await db
    .update(cards)
    .set({
      column: input.column,
      position: input.position,
      updated_at: sql`now()`,
    })
    .where(eq(cards.id, input.card_id))
    .returning();

  revalidatePath('/app');
  return updated[0];
}

export async function updateCardTitle(input: {
  card_id: string;
  title: string;
}): Promise<Card> {
  await requireCardOwnership(input.card_id);

  const updated = await db
    .update(cards)
    .set({
      title: input.title,
      updated_at: sql`now()`,
    })
    .where(eq(cards.id, input.card_id))
    .returning();

  revalidatePath('/app');
  return updated[0];
}

export async function deleteCard(card_id: string): Promise<{ deleted: true }> {
  await requireCardOwnership(card_id);

  await db.delete(cards).where(eq(cards.id, card_id));

  revalidatePath('/app');
  return { deleted: true };
}
