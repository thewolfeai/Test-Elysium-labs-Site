import { auth, currentUser } from '@clerk/nextjs/server';
import { eq, sql } from 'drizzle-orm';
import { db } from '@/db';
import { users } from '@/db/schema';
import type { User } from '@/db/schema';
import { NoOrganization, Unauthorized } from './errors';

// Authenticated context for a server action. Resolves the active Clerk user,
// mirrors them into our `users` table on first sight, and enforces that an
// active Clerk Organization is selected.
//
// In DEV_BYPASS_AUTH=1 mode, Clerk is short-circuited entirely. Every action
// resolves to the seed user/org from src/db/seed.ts. Used while we ship
// frontend without forcing real auth wiring; flip the flag off and Clerk's
// full Org-scoped flow returns.
export type AuthContext = {
  clerkUserId: string;
  orgId: string;
  orgRole: string | null;
  user: User;
};

const BYPASS = process.env.DEV_BYPASS_AUTH === '1';
const BYPASS_CLERK_ID = 'seed-user';
const BYPASS_ORG_ID = 'org_seed_studio';

export async function requireOrgContext(): Promise<AuthContext> {
  if (BYPASS) {
    const user = await ensureLocalUser(BYPASS_CLERK_ID, {
      email: 'seed@elysiumlabs.local',
      name: 'Studio Seed',
      avatar_url: null,
    });
    return {
      clerkUserId: BYPASS_CLERK_ID,
      orgId: BYPASS_ORG_ID,
      orgRole: 'admin',
      user,
    };
  }

  const a = await auth();
  if (!a.userId) throw Unauthorized();
  if (!a.orgId) throw NoOrganization();

  const user = await ensureLocalUser(a.userId);

  return {
    clerkUserId: a.userId,
    orgId: a.orgId,
    orgRole: a.orgRole ?? null,
    user,
  };
}

export async function requireUserContext(): Promise<{
  clerkUserId: string;
  user: User;
}> {
  if (BYPASS) {
    const user = await ensureLocalUser(BYPASS_CLERK_ID, {
      email: 'seed@elysiumlabs.local',
      name: 'Studio Seed',
      avatar_url: null,
    });
    return { clerkUserId: BYPASS_CLERK_ID, user };
  }

  const a = await auth();
  if (!a.userId) throw Unauthorized();
  const user = await ensureLocalUser(a.userId);
  return { clerkUserId: a.userId, user };
}

type Profile = { email: string | null; name: string | null; avatar_url: string | null };

async function ensureLocalUser(clerkId: string, override?: Profile): Promise<User> {
  const existing = await db
    .select()
    .from(users)
    .where(eq(users.clerk_id, clerkId))
    .limit(1);

  if (existing[0]) return existing[0];

  let profile: Profile;
  if (override) {
    profile = override;
  } else {
    const cu = await currentUser();
    profile = {
      email: cu?.emailAddresses?.[0]?.emailAddress ?? null,
      name:
        [cu?.firstName, cu?.lastName].filter(Boolean).join(' ').trim() || null,
      avatar_url: cu?.imageUrl ?? null,
    };
  }

  const inserted = await db
    .insert(users)
    .values({
      clerk_id: clerkId,
      email: profile.email,
      name: profile.name,
      avatar_url: profile.avatar_url,
    })
    .onConflictDoUpdate({
      target: users.clerk_id,
      set: { updated_at: sql`now()` },
    })
    .returning();

  return inserted[0];
}
