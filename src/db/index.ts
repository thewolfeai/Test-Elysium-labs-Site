import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from 'ws';
import * as schema from './schema';

// neon-serverless needs a WebSocket constructor in Node.js (Vercel Functions / dev).
// In the browser/edge it's provided globally. Setting unconditionally is safe.
neonConfig.webSocketConstructor = ws;

// Pool gives us db.transaction(...). Reused across requests under Fluid Compute.
const pool = new Pool({ connectionString: process.env.DATABASE_URL! });

export const db = drizzle(pool, { schema });
