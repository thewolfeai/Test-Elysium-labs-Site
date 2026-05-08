import 'dotenv/config';
import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from 'ws';
import * as schema from './schema';
import {
  activity_log,
  board_members,
  boards,
  cards,
  card_attachments,
  card_comments,
  columns,
  users,
} from './schema';

neonConfig.webSocketConstructor = ws;

const pool = new Pool({ connectionString: process.env.DATABASE_URL! });
const db = drizzle(pool, { schema });

// Seed creates a deterministic studio: one fake user, one fake org, one board
// with three columns and six cards. Useful for local dev and frontend builds
// before real Clerk users exist.
async function seed() {
  console.log('Seeding database…');

  // Wipe in dependency order.
  await db.delete(activity_log);
  await db.delete(card_attachments);
  await db.delete(card_comments);
  await db.delete(cards);
  await db.delete(columns);
  await db.delete(board_members);
  await db.delete(boards);
  await db.delete(users);
  console.log('Tables cleared.');

  const SEED_ORG_ID = 'org_seed_studio';

  const [seedUser] = await db
    .insert(users)
    .values({
      clerk_id: 'seed-user',
      email: 'seed@elysiumlabs.local',
      name: 'Studio Seed',
    })
    .returning();

  const [board] = await db
    .insert(boards)
    .values({
      org_id: SEED_ORG_ID,
      name: 'Studio OS — Default',
      created_by: seedUser.id,
    })
    .returning();

  await db.insert(board_members).values({
    board_id: board.id,
    user_id: seedUser.id,
    role: 'admin',
  });

  const cols = await db
    .insert(columns)
    .values([
      { board_id: board.id, name: 'To Do', position: 1024 },
      { board_id: board.id, name: 'Doing', position: 2048 },
      { board_id: board.id, name: 'Done', position: 3072 },
    ])
    .returning();

  const [todo, doing, done] = cols;

  const seedCards = [
    { column_id: todo.id, position: 1024, title: 'Draft Q3 LP letter' },
    { column_id: todo.id, position: 2048, title: 'Define evaluation rubric for cohort 2' },
    { column_id: doing.id, position: 1024, title: 'Schedule kickoff with venture #4' },
    { column_id: doing.id, position: 2048, title: 'Review infrastructure budget proposal' },
    { column_id: done.id, position: 1024, title: 'Finalize studio brand guidelines' },
    { column_id: done.id, position: 2048, title: 'Onboard legal counsel for portfolio co.' },
  ].map((c) => ({
    board_id: board.id,
    column_id: c.column_id,
    position: c.position,
    title: c.title,
    created_by: seedUser.id,
  }));

  const inserted = await db.insert(cards).values(seedCards).returning();
  console.log(`Inserted board ${board.id} with ${inserted.length} cards.`);

  await pool.end();
  console.log('Seed complete.');
  process.exit(0);
}

seed().catch(async (err) => {
  console.error('Seed failed:', err);
  await pool.end().catch(() => {});
  process.exit(1);
});
