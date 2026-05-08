# Frontend Integration Guide — Elysium Labs

**For:** Whoever is designing/building the frontend (design partner, agent, or contributor).
**Status:** Backend foundation rebuilt against the v1 DoD spec. Schema, server actions, error contract, and auth model are stable.
**Companion doc:** [`EXECUTIVE_SUMMARY.md`](./EXECUTIVE_SUMMARY.md) — full project thesis.
**Last updated:** 2026-05-08

---

## 1. Project context

**Elysium Labs** is an AI venture studio. This repository delivers two products under one auth boundary:

| Product | Audience | Status |
|---|---|---|
| **Public marketing site** (`/`, `/about`, `/ventures`, etc.) | LPs, operators, press | Frontend not yet built. CMS (Payload) and content schemas land in their own phase. |
| **Studio OS** (`/app/*`) | Studio team + venture observers | Backend ready. Needs kanban UI. |

**Immediate target:** the Studio OS at `/app/*`.

---

## 2. Tenancy model — read this before anything else

Studio OS is **organization-scoped**, not user-scoped. The model:

- Every Studio OS user belongs to a **Clerk Organization** (the studio).
- Every board belongs to one organization (`boards.org_id`).
- Within an organization, access to a board is governed by **`board_members`**: per-board role of `admin` / `member` / `observer`.
- A user with no active organization cannot use Studio OS — server actions return `{ ok: false, code: 'no_organization' }`.

**Frontend implications:**
- `/app` must check for active org first. If none, route to org create/select.
- Use Clerk's `<OrganizationSwitcher />` somewhere prominent.
- Read-only UI (no edit affordances, no DnD targets) when current user's `role === 'observer'` for a given board. Server enforces too — UI is a courtesy.

> **Action required from Drake:** Enable Organizations in Clerk Dashboard before this ships. Until enabled, `auth().orgId` is always null and Studio OS is unreachable.

---

## 3. Server action contract — every action returns a `Result<T>`

Every server action returns a discriminated union:

```ts
type Result<T> =
  | { ok: true; data: T }
  | { ok: false; code: ErrorCode; message: string; fields?: Record<string, string> };

type ErrorCode =
  | 'unauthorized'      // not signed in            → /sign-in
  | 'no_organization'   // signed in, no active org → /app/select-org
  | 'forbidden'         // wrong role               → toast or read-only UI
  | 'not_found'         // also masks 403           → /app fallback
  | 'validation'        // bad input; fields filled → inline form errors
  | 'conflict'          // optimistic concurrency   → refetch + retry
  | 'internal';         // unexpected               → generic toast
```

**Never** rely on `try/catch` for action errors. Actions only throw on unrecoverable platform failure. Pattern-match on `result.ok` and `result.code`.

```ts
'use client';
import { createCard } from '@/lib/actions/cards';

const r = await createCard({ board_id, column_id, title });
if (!r.ok) {
  if (r.code === 'validation') setFieldErrors(r.fields ?? {});
  else if (r.code === 'forbidden') toast('Read-only access');
  else if (r.code === 'no_organization') router.replace('/app/select-org');
  else toast(r.message);
  return;
}
// r.data is the new Card
```

---

## 4. Data model (canonical)

```
users (uuid id, clerk_id text uniq, email, name, avatar_url, …)
boards (uuid id, org_id text, name, created_by FK→users, archived_at, …)
board_members (board_id+user_id PK, role: 'admin'|'member'|'observer')
columns (uuid id, board_id FK, name, position float8)
cards (uuid id, board_id FK, column_id FK, position float8, title, description,
       assignee_id FK→users nullable, due_at, labels text[], created_by, archived_at, …)
card_comments (uuid id, card_id FK, author_id FK, body, …)        -- v2 surface
card_attachments (uuid id, card_id FK, blob_url, filename, mime,  -- v2 surface
                  size_bytes, uploaded_by FK, …)
activity_log (uuid id, org_id, board_id, card_id, actor_id FK,
              verb, payload, created_at)                          -- append-only
```

**Position model:** fractional indexing. To insert between cards at positions `A` and `B`, send `(A + B) / 2`. To append, omit and the server picks `max + 1024`. `double precision` gives ~15 digits of headroom; in practice, rebalance after ~30 reorderings between adjacent positions.

**Labels:** Postgres `text[]`. Send as `string[]`. Max 20 labels per card, 40 chars per label.

---

## 5. Server actions surface (v1)

### Boards (`@/lib/actions/boards`)

| Action | Input | Returns |
|---|---|---|
| `listBoards()` | — | `Board[]` (current user's boards in current org, newest first) |
| `getBoard({ board_id })` | `{ board_id: uuid }` | `{ board, columns, cards, role }` |
| `createBoard({ name })` | `{ name: 1..120 chars }` | `Board` (creator becomes `admin`, default 3 columns inserted) |
| `renameBoard({ board_id, name })` | | `Board` (admin only) |
| `archiveBoard({ board_id })` | | `Board` (admin only; soft delete via `archived_at`) |

### Cards (`@/lib/actions/cards`)

| Action | Input | Returns |
|---|---|---|
| `createCard({ board_id, column_id, title, description? })` | title 1..280 | `Card` (appended to column) |
| `moveCard({ card_id, column_id, position })` | position must be finite ≥ 0 | `Card` (cross-board moves rejected) |
| `updateCard({ card_id, title?, description?, assignee_id?, due_at?, labels? })` | partial patch | `Card` |
| `deleteCard({ card_id })` | | `{ id }` |

All mutations require `admin` or `member` role on the target board. Observers receive `{ ok: false, code: 'forbidden' }`.

### Validation (full schema in [`src/lib/validation.ts`](./src/lib/validation.ts))

- All UUIDs validated.
- Strings trimmed and length-bounded.
- Numbers must be finite and non-negative (no `NaN`, `Infinity`).
- `due_at` accepts ISO 8601 strings; server converts to `Date`.

---

## 6. Auth flow

```
User → /app/* → proxy.ts (Clerk middleware)
                ↓ unauthenticated
                /sign-in
                ↓ authenticated, no active org
                /app/select-org  ← frontend builds this
                ↓ authenticated + active org
                /app  (Studio OS)
```

Inside any server component or client action handler:

```ts
import { auth } from '@clerk/nextjs/server';
const { userId, orgId, orgRole } = await auth();
```

The server action layer also enforces this — there's no path to data without both `userId` and `orgId`.

---

## 7. v1 DoD checklist (spec §10)

The frontend is "done for v1" when:

- [ ] Authenticated team members can create boards, columns, cards.
- [ ] Two users on the same board see each other's changes within 500ms (Liveblocks).
- [ ] Drag-drop works with mouse, touch, and keyboard (`dnd-kit`).
- [ ] Page reload preserves exact board state.
- [ ] Activity log records every state change. *(Backend: ✅. Frontend should expose it on each board.)*
- [ ] Read-only "share board" view for observers.
- [ ] E2E Playwright tests cover: board creation, card lifecycle, multi-user drag-drop, reconnect.

The backend already inserts to `activity_log` on every mutation. Surface a side-panel or drawer that streams it.

---

## 8. Tech assumptions for the frontend

- **Next.js 16 App Router** + React 19. Server Components by default, `'use client'` only where interactivity demands.
- **Tailwind v4** + **shadcn/ui** for primitives.
- **Motion** + **GSAP** for sequences (used surgically).
- **dnd-kit** for kanban drag-drop. Required for keyboard accessibility.
- **Liveblocks** for real-time. Wire one room per `board_id`. (Phase 7 of build sequence — not blocking initial UI build, but the data shape should anticipate it.)
- **Vercel Blob** for attachments. Card-attachments table exists; upload flow lands in Phase 7.

---

## 9. What the frontend should NOT assume

- **Don't store auth state in any non-Clerk store.** Read from `auth()`/`useUser()`/`useOrganization()` directly.
- **Don't mirror the database into a client store as a source of truth.** Server Components fetch + Liveblocks for real-time deltas. Client cache is read-through, not authoritative.
- **Don't catch action errors with try/catch and discard them.** Always pattern-match on `result.ok`. If `code === 'internal'`, log to PostHog/Sentry — that's a real bug.
- **Don't compute card positions client-side without bounds.** Use the spec'd fractional indexing. If precision drops below ~10 digits between neighbors, ask the server for a rebalance (TODO: rebalance endpoint).

---

## 10. Where to start

1. `/app` route: render `<BoardsList />` from `listBoards()` result. Empty state if `data.length === 0`.
2. `/app/boards/[id]` route: server component calls `getBoard({ board_id })`. Pass to `<KanbanBoard />` client component.
3. Build the kanban with `dnd-kit`. Drag-end calls `moveCard({ card_id, column_id, position })`.
4. Quick-add: cmd-K palette opens a card-create modal that calls `createCard()`.
5. Wire Liveblocks last — it's a layer on top of the working CRUD UI, not the foundation.

---

## 11. Pending backend follow-ups (TODO)

- Clerk webhook → `users` table sync (currently lazy-on-first-action).
- Position rebalance endpoint when float precision degrades.
- `inviteMember`, `updateMemberRole`, `removeMember` actions for `board_members`.
- Comments + attachments server actions (schemas already in DB).
- Payload CMS integration for marketing site content.
- Vercel BotID / rate limiting on public-facing routes.
- Vitest + Playwright harness.
