# Frontend Integration Guide — Elysium Labs

**For:** Whoever is designing/building the frontend (Claude design canvas, design partner, or another agent).
**Status:** Backend MVP complete and deployed. Frontend pending.
**Companion doc:** [`EXECUTIVE_SUMMARY.md`](./EXECUTIVE_SUMMARY.md) — full project thesis and brand intent.
**Last updated:** 2026-05-08

---

## 1. Project context (read first)

**Elysium Labs** is an AI venture studio. This repository delivers two products under one auth boundary:

| Product | Audience | Status |
|---|---|---|
| **Public marketing site** (`/`, `/about`, `/ventures`, etc.) | LPs, prospective operators, press | Backend deferred to v0.5+ — not in MVP. Frontend can be built greenfield when ready. |
| **Studio OS** (`/app/*`) | Internal Elysium Labs team | **Backend complete and live.** Needs frontend (kanban UI). |

**Your immediate target:** the Studio OS at `/app`. Drag-and-droppable kanban with three columns (`todo`, `doing`, `done`).

---

## 2. Live URLs and repo

| | |
|---|---|
| **Production** | https://test-elysium-labs-site.vercel.app |
| **GitHub** | https://github.com/thewolfeai/Test-Elysium-labs-Site |
| **Vercel project** | `drake-wolfes-projects/test-elysium-labs-site` |
| **Database** | Neon Postgres (free tier, `iad1` region), seeded with 1 board + 6 cards |
| **Auth** | Clerk (test instance, free plan) |

The backend is a full-stack Next.js 16 app — there is no separate API server. The "frontend" you're building is just React Server/Client Components inside this same repo, calling the Server Actions defined below.

---

## 3. What's already built (backend)

### 3.1 Stack

- **Next.js 16.2.6** (App Router, Server Actions, Turbopack)
- **React 19.2** + **TypeScript** (strict)
- **Tailwind CSS v4** (default theme — you can configure it however you want)
- **Drizzle ORM** + **Neon Postgres** (HTTP driver, edge-safe)
- **Clerk** (auth, hosted sign-in/sign-up pages)
- **pnpm** package manager
- Deployed on **Vercel** (Fluid Compute by default)

### 3.2 Database tables (don't modify schema; just consume)

```
boards
  id              uuid (pk, default gen_random_uuid())
  name            text not null
  owner_clerk_id  text not null    ← Clerk user ID; no separate users table
  created_at      timestamptz not null default now()
  updated_at      timestamptz not null default now()

cards
  id          uuid (pk)
  board_id    uuid not null fk → boards(id) ON DELETE CASCADE
  column      text not null    ← CHECK constraint: only 'todo' | 'doing' | 'done'
  position    real not null    ← float, fractional indexing
  title       text not null
  created_at  timestamptz not null default now()
  updated_at  timestamptz not null default now()
  index on (board_id, column, position)
```

Seeded data already in production: 1 board ("Studio OS — Default") with 6 cards split 2/2/2 across the three columns.

### 3.3 Routes already implemented

| Route | What's there | Your job |
|---|---|---|
| `/` | Plain placeholder (`<h1>Elysium Labs — backend ready</h1>`) | Replace with marketing site (or leave for now — Studio OS is the priority) |
| `/sign-in` | Clerk's hosted `<SignIn />` component | Style if desired (Clerk has theming props), or replace with custom Clerk components |
| `/sign-up` | Clerk's hosted `<SignUp />` component | Same as above |
| `/app` | Plain placeholder rendering `userId` + a JSON dump of the user's boards | **Replace with the kanban UI** |

### 3.4 Auth model (Clerk)

- `<ClerkProvider>` is wrapped around the entire app in [`src/app/layout.tsx`](./src/app/layout.tsx). You don't need to add it.
- The middleware at [`src/proxy.ts`](./src/proxy.ts) protects `/app/*` — unauthenticated visitors are auto-redirected to `/sign-in`.
- After sign-in, users are redirected to `/app` (controlled by env var `NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/app`).

**Reading user state in Client Components:**
```tsx
'use client';
import { useUser, UserButton, SignedIn, SignedOut } from '@clerk/nextjs';

export function Header() {
  const { user } = useUser();
  return (
    <header>
      <SignedIn>
        <span>Hello, {user?.firstName}</span>
        <UserButton />
      </SignedIn>
      <SignedOut>
        <a href="/sign-in">Sign in</a>
      </SignedOut>
    </header>
  );
}
```

**Reading user state in Server Components:**
```tsx
import { auth, currentUser } from '@clerk/nextjs/server';

export default async function Page() {
  const { userId } = await auth();        // just the ID, fastest
  const user = await currentUser();        // full user object (name, email, etc.)
  return <div>Hi {user?.firstName}</div>;
}
```

---

## 4. The integration contract — Server Actions

This is **the API surface you'll consume.** All actions are typed, server-side, and handle auth + DB. You import them from your components and call them like any async function. They run on the server (Next.js handles the RPC).

### 4.1 Boards

Import path: `@/lib/actions/boards`

```ts
import { listBoards, getBoard, createBoard } from '@/lib/actions/boards';
```

**Signatures:**

```ts
// Returns boards owned by the currently signed-in user.
// Throws 'Unauthorized' if not signed in.
listBoards(): Promise<Board[]>

// Returns a board + its cards if owned by current user, else null.
getBoard(boardId: string): Promise<{ board: Board; cards: Card[] } | null>

// Creates a new board owned by the current user.
// Auto-revalidates /app.
createBoard(name: string): Promise<Board>
```

### 4.2 Cards

Import path: `@/lib/actions/cards`

```ts
import {
  createCard,
  moveCard,
  updateCardTitle,
  deleteCard,
} from '@/lib/actions/cards';
```

**Signatures:**

```ts
// Creates a card. Position auto-computed (max position in column + 1024, or 1024 if empty).
createCard(input: {
  board_id: string;
  column: 'todo' | 'doing' | 'done';
  title: string;
}): Promise<Card>

// THE critical one for drag-drop. Updates column AND position atomically.
moveCard(input: {
  card_id: string;
  column: 'todo' | 'doing' | 'done';
  position: number;
}): Promise<Card>

// Rename a card.
updateCardTitle(input: {
  card_id: string;
  title: string;
}): Promise<Card>

// Hard delete.
deleteCard(card_id: string): Promise<{ deleted: true }>
```

### 4.3 TypeScript types

Import from `@/db/schema`:

```ts
import type { Board, NewBoard, Card, NewCard } from '@/db/schema';

// Board
{
  id: string;
  name: string;
  owner_clerk_id: string;
  created_at: Date;
  updated_at: Date;
}

// Card
{
  id: string;
  board_id: string;
  column: string;          // narrow to 'todo' | 'doing' | 'done' in your UI
  position: number;
  title: string;
  created_at: Date;
  updated_at: Date;
}
```

The `column` field in `Card` is typed as `string` (because Drizzle infers from the text column). Cast or narrow it to the union type in your UI:

```ts
type ColumnId = 'todo' | 'doing' | 'done';
const column = card.column as ColumnId;
```

### 4.4 Auth errors

All actions throw `Error('Unauthorized')` if:
- The user isn't signed in, OR
- The card/board doesn't belong to them

Wrap calls in try/catch in Client Components and route to `/sign-in` on `Unauthorized`. The middleware already prevents most of these from reaching the action, but defense-in-depth.

---

## 5. Recommended frontend implementation pattern

### 5.1 Studio OS page structure (proposed)

```
src/app/app/
  page.tsx                 ← server component: fetch boards, render board picker or first board
  layout.tsx               ← (optional) shared shell for /app/* with header + nav
  boards/
    [boardId]/
      page.tsx             ← server component: fetch board + cards, render kanban
```

### 5.2 Drag-and-drop with dnd-kit (recommended)

Install:
```bash
pnpm add @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities
```

Pattern — a Client Component that wraps the kanban and calls `moveCard` on drop:

```tsx
'use client';
import { DndContext, type DragEndEvent } from '@dnd-kit/core';
import { useTransition, useOptimistic } from 'react';
import { moveCard } from '@/lib/actions/cards';
import type { Card } from '@/db/schema';

type ColumnId = 'todo' | 'doing' | 'done';

export function Kanban({ initialCards }: { initialCards: Card[] }) {
  const [, startTransition] = useTransition();

  // Optimistic state — UI updates before the server confirms
  const [optimisticCards, setOptimisticCards] = useOptimistic(initialCards);

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over) return;

    const cardId = active.id as string;
    const newColumn = over.data.current?.column as ColumnId;
    const newPosition = computePosition(optimisticCards, newColumn, over);

    // 1. Optimistic UI update (instant)
    setOptimisticCards((cards) =>
      cards.map((c) =>
        c.id === cardId ? { ...c, column: newColumn, position: newPosition } : c
      )
    );

    // 2. Persist server-side (background)
    startTransition(async () => {
      await moveCard({ card_id: cardId, column: newColumn, position: newPosition });
    });
  }

  return <DndContext onDragEnd={handleDragEnd}>{/* columns + cards */}</DndContext>;
}

// Helper: pick a position between siblings using fractional indexing
function computePosition(cards: Card[], column: ColumnId, over: any): number {
  const colCards = cards
    .filter((c) => c.column === column)
    .sort((a, b) => a.position - b.position);
  // ... compute midpoint between targets, default to last + 1024 ...
  return colCards.length > 0 ? colCards[colCards.length - 1].position + 1024 : 1024;
}
```

**Fractional indexing** is the trick: `position` is a float, so when reordering between two cards with positions `1024` and `2048`, you set the moved card to `1536`. No need to renumber siblings. The spacing (1024) is intentional — gives 10+ levels of subdivision before precision becomes a concern.

### 5.3 Server Component fetches data, Client Component handles interactivity

```tsx
// src/app/app/page.tsx — Server Component
import { listBoards } from '@/lib/actions/boards';
import { getBoard } from '@/lib/actions/boards';
import { Kanban } from './_components/kanban';

export default async function StudioOSPage() {
  const userBoards = await listBoards();
  const first = userBoards[0];
  if (!first) return <CreateFirstBoardPrompt />;

  const data = await getBoard(first.id);
  if (!data) return null;

  return <Kanban initialCards={data.cards} />;
}
```

### 5.4 Form actions (create card, rename card)

For mutations triggered by forms or buttons, two patterns work:

**Pattern A — `<form action={...}>` (progressive enhancement, no JS needed):**
```tsx
async function handleCreateCard(formData: FormData) {
  'use server';
  await createCard({
    board_id: formData.get('board_id') as string,
    column: formData.get('column') as 'todo' | 'doing' | 'done',
    title: formData.get('title') as string,
  });
}

<form action={handleCreateCard}>
  <input name="title" required />
  <input type="hidden" name="board_id" value={boardId} />
  <input type="hidden" name="column" value="todo" />
  <button>Add card</button>
</form>
```

**Pattern B — Client Component with `useTransition`:**
```tsx
'use client';
import { useTransition } from 'react';
import { createCard } from '@/lib/actions/cards';

export function AddCardButton({ boardId, column }: { ... }) {
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => start(() => createCard({ board_id: boardId, column, title: 'New card' }))}
    >
      + Add
    </button>
  );
}
```

---

## 6. What you can install (frontend deps)

The backend committed to nothing on the frontend side beyond Tailwind v4 (which `create-next-app` ships by default). You have full latitude. The executive summary recommends:

- **shadcn/ui** — primitives (`pnpm dlx shadcn@latest init`)
- **dnd-kit** — drag-and-drop (recommended above)
- **Motion** (Framer Motion successor) — animations
- **GSAP + ScrollTrigger** — surgical use for hero/scroll sequences
- **Lenis** — smooth scroll
- **React Three Fiber + Drei** — only if you want a WebGL accent in the marketing hero (lazy-load to protect LCP)

These are *recommendations*, not requirements. Pick what serves the design.

---

## 7. What you SHOULD NOT modify

These directories are owned by the backend layer. Treat them as read-only:

| Path | Why |
|---|---|
| `src/db/**` | Schema, migrations, types — changing breaks the data layer |
| `src/lib/actions/**` | Server Actions — your contract; modifying changes behavior the database expects |
| `src/proxy.ts` | Auth middleware — incorrect changes can break auth gating |
| `drizzle/**` | Generated migrations — any new schema needs a coordinated migration |
| `drizzle.config.ts` | Drizzle Kit configuration |
| `.env.local` | Secrets — never commit this; pull via `vercel env pull` if missing |

If you need a new field on `cards` (e.g. assignee, due date, label), coordinate with the backend — it requires a migration.

---

## 8. What you CAN modify freely

| Path | Notes |
|---|---|
| `src/app/page.tsx` | The marketing/landing root. Currently a placeholder. |
| `src/app/app/page.tsx` | The Studio OS entry. Currently a placeholder JSON dump — replace with kanban. |
| `src/app/app/**` | Add nested routes (`/app/boards/[id]`, etc.) |
| `src/app/sign-in/**`, `src/app/sign-up/**` | Style or replace Clerk's hosted components |
| `src/app/layout.tsx` | Root layout — keep `<ClerkProvider>`, but add fonts, theme provider, header, etc. |
| `src/app/globals.css` | Your global styles |
| `src/components/**` | Create freely — your component library |
| `src/lib/**` (except `actions/`) | Frontend utilities, hooks, helpers |
| `tailwind.config.ts`, `postcss.config.mjs` | Theme configuration |
| `next.config.ts` | Next.js config (for image domains, etc.) |
| `package.json` | Add deps freely |

---

## 9. Local development setup

```bash
# Clone
git clone https://github.com/thewolfeai/Test-Elysium-labs-Site.git
cd Test-Elysium-labs-Site

# Install
pnpm install

# Pull env vars (requires Vercel CLI auth + project membership)
vercel link --yes --project test-elysium-labs-site --scope drake-wolfes-projects
vercel env pull .env.local

# Dev server
pnpm dev
# → http://localhost:3000
```

If you don't have Vercel CLI access, the project owner can share `.env.local` securely (1Password, Doppler, etc.). Required env vars:
- `DATABASE_URL` — Neon pooled connection
- `DATABASE_URL_UNPOOLED` — Neon direct connection (for migrations only)
- `CLERK_SECRET_KEY`
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in`
- `NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up`
- `NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/app`
- `NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/app`

---

## 10. Design intent (read the executive summary)

The full thesis lives in [`EXECUTIVE_SUMMARY.md`](./EXECUTIVE_SUMMARY.md). Critical points for you:

- **Visual fidelity is load-bearing.** Visitors price the studio's competence based on what they see in 8 seconds. Production-grade animations, real WebGL where it earns its weight, no generic AI aesthetic.
- **Dark mode is the default.** Light mode optional, brand-tuned (not just inverted).
- **Performance budget:** LCP < 1.5s on cable, INP < 200ms, CLS < 0.05.
- **Accessibility:** WCAG 2.2 AA minimum. Keyboard-first kanban (dnd-kit handles this if you use its keyboard sensors). `prefers-reduced-motion` respected.
- **Variable fonts only.** One serif display + one geometric sans + one mono.
- **Studio OS aesthetic:** think Linear / Notion / Height — fast, dense, opinionated, no fluff. Marketing site can be more expressive; the internal tool should feel like a daily-driver.

---

## 11. Out of scope for this MVP (don't build yet)

These were considered and explicitly deferred:

- Marketing data tables (ventures, articles, investor inquiries) — Payload CMS will own this in v0.5+
- Real-time multi-user collab on the kanban — Liveblocks, deferred until single-user MVP ships
- Card comments, labels, due dates, assignees, attachments
- Activity log
- File uploads (Vercel Blob)
- Email (Resend)
- Custom column types (hardcoded `todo` / `doing` / `done` only for now)

If a design calls for any of these, flag it — they're not blocked, just sequenced after MVP ships.

---

## 12. Questions / contact

Backend questions, schema changes, env var issues → ping Drake (project lead).
For server-action behavior questions, the source of truth is the code in `src/lib/actions/*.ts` — those files are short and readable; check them directly when in doubt.

That's the whole contract. Build something beautiful.
