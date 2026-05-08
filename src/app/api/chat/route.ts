import { NextRequest } from 'next/server';
import { anthropic } from '@ai-sdk/anthropic';
import { streamText, convertToModelMessages, type UIMessage } from 'ai';
import { z } from 'zod';
import { db } from '@/db';
import {
  activity_log,
  board_members,
  boards,
  cards,
  columns,
} from '@/db/schema';
import { and, desc, eq } from 'drizzle-orm';
import { requireOrgContext } from '@/lib/auth';

export const runtime = 'nodejs';
export const maxDuration = 30;

// Studio chat. The widget streams to /api/chat with the current UIMessages and
// optional context (board id / selected card id). We serialize a tight studio
// snapshot — board, columns, card titles, recent activity — into the system
// prompt so the model can answer "what's blocking us / what's in review / who
// owns this" without the user re-pasting state.

const bodySchema = z.object({
  messages: z.array(z.any()),
  context: z
    .object({
      boardId: z.string().uuid().optional(),
      cardId: z.string().uuid().optional(),
    })
    .optional(),
});

export async function POST(req: NextRequest) {
  let parsed: z.infer<typeof bodySchema>;
  try {
    parsed = bodySchema.parse(await req.json());
  } catch {
    return new Response('Bad request', { status: 400 });
  }

  // Auth gate. In bypass mode this resolves to seed user/org.
  let ctx;
  try {
    ctx = await requireOrgContext();
  } catch {
    return new Response('Unauthorized', { status: 401 });
  }

  const studioContext = await buildStudioContext(ctx.orgId, parsed.context);

  const system = `You are Studio Assistant for Elysium Labs — a venture studio. You help operators reason about boards, tasks, ventures, and decisions. Be concise, opinionated, and structural. Use markdown when it helps readability (headings sparingly, lists when enumerating, code spans for IDs/columns). Do not invent task IDs or numbers — only reference what appears in the studio context below.

# Studio context
Operator: ${ctx.user.name ?? ctx.user.email ?? ctx.clerkUserId}
Organization: ${ctx.orgId}
Role on current board: ${ctx.orgRole ?? 'unknown'}

${studioContext}

When the operator asks a strategy or prioritization question, ground your answer in the tasks/columns above. When they ask "what should I do next?", suggest specific cards by their column and title. When they ask about something not in context, say you don't see it and offer what they could check.`;

  const result = streamText({
    model: anthropic('claude-sonnet-4-6'),
    system,
    messages: await convertToModelMessages(parsed.messages as UIMessage[]),
    temperature: 0.4,
  });

  return result.toUIMessageStreamResponse();
}

async function buildStudioContext(
  orgId: string,
  ctx?: { boardId?: string; cardId?: string },
) {
  if (!ctx?.boardId) {
    return '_No specific board selected — answer in general studio terms._';
  }

  const access = await db
    .select({ board: boards })
    .from(boards)
    .innerJoin(board_members, eq(board_members.board_id, boards.id))
    .where(and(eq(boards.id, ctx.boardId), eq(boards.org_id, orgId)))
    .limit(1);
  const board = access[0]?.board;
  if (!board) return '_The referenced board is not visible to this operator._';

  const [boardCols, boardCards, activity] = await Promise.all([
    db
      .select()
      .from(columns)
      .where(eq(columns.board_id, board.id))
      .orderBy(columns.position),
    db
      .select()
      .from(cards)
      .where(eq(cards.board_id, board.id))
      .orderBy(cards.position)
      .limit(80),
    db
      .select({
        verb: activity_log.verb,
        created_at: activity_log.created_at,
        payload: activity_log.payload,
      })
      .from(activity_log)
      .where(eq(activity_log.board_id, board.id))
      .orderBy(desc(activity_log.created_at))
      .limit(15),
  ]);

  const colMap = new Map(boardCols.map((c) => [c.id, c.name]));
  const byCol = new Map<string, typeof boardCards>();
  for (const c of boardCols) byCol.set(c.id, []);
  for (const card of boardCards) {
    if (!byCol.has(card.column_id)) byCol.set(card.column_id, []);
    byCol.get(card.column_id)!.push(card);
  }

  const colSection = boardCols
    .map((col) => {
      const list = byCol.get(col.id) ?? [];
      const lines = list
        .map(
          (c) =>
            `  - ${c.title}${c.labels.length ? ` _(${c.labels.join(', ')})_` : ''}${
              c.due_at ? ` · due ${new Date(c.due_at).toISOString().slice(0, 10)}` : ''
            }`,
        )
        .join('\n');
      return `## ${col.name} (${list.length})\n${lines || '  _empty_'}`;
    })
    .join('\n\n');

  let selected = '';
  if (ctx.cardId) {
    const card = boardCards.find((c) => c.id === ctx.cardId);
    if (card) {
      selected = `\n\n## Currently selected card\n- **${card.title}**\n  - column: \`${
        colMap.get(card.column_id) ?? '—'
      }\`\n  - description: ${card.description ?? '_none_'}\n  - labels: ${
        card.labels.join(', ') || '_none_'
      }\n`;
    }
  }

  const activitySection =
    activity.length === 0
      ? ''
      : '\n\n## Recent activity\n' +
        activity
          .map(
            (a) =>
              `- ${new Date(a.created_at).toISOString().slice(0, 16).replace('T', ' ')} · ${a.verb}${
                a.payload ? ` ${a.payload}` : ''
              }`,
          )
          .join('\n');

  return `# Board: ${board.name}\n\n${colSection}${selected}${activitySection}`;
}
