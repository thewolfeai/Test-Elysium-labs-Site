import 'dotenv/config';
import { Pool, neonConfig } from '@neondatabase/serverless';
import ws from 'ws';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

neonConfig.webSocketConstructor = ws;

// Greenfield reset: drops every table in `public`, replays the latest Drizzle
// migration, leaves the DB ready for `pnpm db:seed`. Only run this against a
// dev DB with no real data.

const pool = new Pool({ connectionString: process.env.DATABASE_URL! });

async function main() {
  const client = await pool.connect();
  try {
    console.log('Dropping all tables in `public`…');
    await client.query(`
      DO $$ DECLARE r RECORD;
      BEGIN
        FOR r IN (SELECT tablename FROM pg_tables WHERE schemaname='public') LOOP
          EXECUTE 'DROP TABLE IF EXISTS public.' || quote_ident(r.tablename) || ' CASCADE';
        END LOOP;
      END $$;
    `);

    const dir = join(process.cwd(), 'drizzle');
    const sqlFiles = readdirSync(dir)
      .filter((f) => f.endsWith('.sql'))
      .sort();
    if (sqlFiles.length === 0) throw new Error('No .sql migration files in drizzle/');

    for (const file of sqlFiles) {
      console.log('Applying', file, '…');
      const sql = readFileSync(join(dir, file), 'utf8');
      // Drizzle's statement-breakpoint comment splits multi-statement files.
      const statements = sql.split('--> statement-breakpoint');
      for (const stmt of statements) {
        const trimmed = stmt.trim();
        if (trimmed) await client.query(trimmed);
      }
    }
    console.log('Reset complete.');
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch(async (err) => {
  console.error('Reset failed:', err);
  await pool.end().catch(() => {});
  process.exit(1);
});
