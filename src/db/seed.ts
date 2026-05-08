import 'dotenv/config';
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema';
import { boards, cards } from './schema';

const sql = neon(process.env.DATABASE_URL!);
const db = drizzle(sql, { schema });

async function seed() {
  console.log('Seeding database...');

  // Truncate in dependency order (cards first, then boards)
  await db.delete(cards);
  await db.delete(boards);
  console.log('Tables cleared.');

  // Insert one board
  const [board] = await db
    .insert(boards)
    .values({
      name: 'Studio OS — Default',
      owner_clerk_id: 'seed-user',
    })
    .returning();

  console.log(`Inserted board: ${board.id}`);

  // Insert six cards — 2 per column
  const seedCards = [
    {
      board_id: board.id,
      column: 'todo' as const,
      position: 1024,
      title: 'Draft Q3 LP letter',
    },
    {
      board_id: board.id,
      column: 'todo' as const,
      position: 2048,
      title: 'Define evaluation rubric for cohort 2',
    },
    {
      board_id: board.id,
      column: 'doing' as const,
      position: 1024,
      title: 'Schedule kickoff with venture #4',
    },
    {
      board_id: board.id,
      column: 'doing' as const,
      position: 2048,
      title: 'Review infrastructure budget proposal',
    },
    {
      board_id: board.id,
      column: 'done' as const,
      position: 1024,
      title: 'Finalize studio brand guidelines',
    },
    {
      board_id: board.id,
      column: 'done' as const,
      position: 2048,
      title: 'Onboard legal counsel for portfolio co.',
    },
  ];

  const inserted = await db.insert(cards).values(seedCards).returning();
  console.log(`Inserted ${inserted.length} cards.`);

  console.log('Seed complete.');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
