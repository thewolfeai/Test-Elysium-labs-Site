# Elysium Labs — Executive Summary

**Document type:** Founding technical & product thesis
**Audience:** Founders, technical co-founder (AI), engineering hires, design partners
**Status:** v0.1 — initial commitment. Edits welcome; deletions require justification.
**Last updated:** 2026-05-08

---

## 1. What we are building

Elysium Labs is an **AI venture studio**. We don't just write checks — we incubate, build, and operate AI-native ventures from zero. This repository delivers two distinct products that share one auth boundary:

| Product | Audience | Primary goal |
|---|---|---|
| **Public site** (`elysiumlabs.com`) | LPs, prospective operators, press, founders looking for a studio partner | Earn credibility in 8 seconds; convert qualified inbound (deal flow, talent, capital) |
| **Studio OS** (`/app`, gated) | Internal team & embedded venture operators | Run the studio: track work across ventures with a Monday.com-style Kanban, manage venture-level boards, surface portfolio status |

These have very different success criteria. The site is a **showcase** — its job is fidelity, narrative, and conversion. The Studio OS is an **operations product** — its job is reliability, real-time collaboration, and zero friction for daily use.

### Why this is interesting (the real thesis)

Most venture studio sites are lookbooks: a header, a portfolio grid, a contact form. We're building something that *demonstrates the studio's capabilities by existing*: world-class fidelity on the front, a real internal product on the back. The site itself is the first piece of evidence that we can ship.

---

## 2. Public site — content architecture

### 2.1 Site map

```
/                       Hero, thesis, signature ventures, latest news, CTA
/about                  Who we are — partners, operating model, philosophy
/what-we-do             What a venture studio actually does (vs. accelerator/VC)
/ventures               Portfolio grid, filterable by stage / sector
/ventures/[slug]        Per-venture deep page — story, team, traction, links
/invest                 LP / co-invest pitch — thesis, fund mechanics, contact
/news                   Editorial — articles, essays, press
/news/[slug]            Long-form article reader
/contact                Single contact router (founder / investor / press / careers)
/login                  Auth gateway → /app
/app/*                  Studio OS (gated)
```

### 2.2 Section-by-section intent

- **Hero** — high-fidelity opening. Animated wordmark, kinetic typography, optional WebGL accent. The first frame should tell the visitor *the bar we operate at*.
- **Who we are** — short and confident. Partner bios, operating model in one diagram, the venture studio thesis in <100 words.
- **What we do** — the differentiator. We don't just invest; we co-found. This page is where we earn the right to charge studio economics.
- **Ventures** — every active and graduated venture, with stage badges, traction signals, and a clear CTA per venture (visit, request access, invest).
- **Investment opportunities** — for accredited investors and strategic LPs. Includes fund thesis, current open allocations, data room request. Compliance-aware (no public solicitation of unregistered securities — copy reviewed by counsel before launch).
- **News & insights** — managed via headless CMS so non-engineers can publish. RSS + Beehiiv newsletter integration.
- **Member login** — single button, opens `/login`.

---

## 3. Studio OS — internal product

### 3.1 Core feature: Kanban task tracking

Modeled after Monday.com / Linear / Trello, optimized for a small studio team running multiple ventures in parallel.

**Capabilities (v1):**
- Multi-board workspaces (one board per venture, plus shared studio boards)
- Columns: To Do → Doing → Done (configurable per board)
- Cards with: title, rich-text description, assignee(s), due date, labels, attachments, comments, activity log
- Drag-and-drop between columns and within columns (keyboard-accessible)
- Real-time multi-user sync (cursors, optimistic updates, conflict resolution)
- Filters: by assignee, label, due window
- Quick-add (cmd/ctrl-K palette)
- Read-only "share board" view for venture observers

**Capabilities (v2 — explicitly out of v1):**
- Custom column types (status, person, timeline, formula) — Monday.com's real moat
- Automation rules ("when card moves to Done, post to Slack")
- Per-venture metrics dashboard
- AI summarization of board state ("what shipped this week?")

**Out of scope, ever:** time tracking, invoicing, full CRM. This is internal ops, not a SaaS product.

### 3.2 Roles & permissions

| Role | Access |
|---|---|
| Admin (founders) | Everything |
| Member (employee) | All boards, all cards |
| Venture observer | Read-only on assigned boards |
| Public | Nothing under `/app` |

### 3.3 Why a real Kanban (and not just Notion)

Because we will use this every day. Notion's board view is fine until ~50 cards, then it falls over. A purpose-built collaborative Kanban with optimistic updates, real-time presence, and keyboard-first UX pays for itself within the first quarter of operation. Building it ourselves also means we own the data model and can evolve toward studio-specific views (cap table snapshots, venture timelines, kill-or-double-down decisions) that no off-the-shelf tool will give us.

---

## 4. Technology stack — committed, with reasoning

These are *commitments*, not options. Each choice is justified; if reality changes the constraints, we revisit. May 2026 best-practice baseline.

### 4.1 Frontend & framework

| Choice | Why |
|---|---|
| **Next.js 16 (App Router)** | Cache Components are GA, Turbopack is stable for production builds, View Transitions API is mature. Default for Vercel-hosted apps. |
| **TypeScript (strict)** | Non-negotiable. Strict mode from day one — retrofitting is brutal. |
| **Tailwind CSS v4** | New engine, native CSS variables, faster builds. Pairs with shadcn/ui. |
| **shadcn/ui** | Component primitives we own (copy-in, not dependency). Customizable to match the brand without fighting a library. |
| **Motion (Framer Motion successor)** | Primary animation library. Layout animations, gesture support, scroll-driven. |
| **GSAP + ScrollTrigger** | For complex sequences (hero, ventures parallax, page transitions). Used surgically — not everywhere. |
| **React Three Fiber + Drei** | Optional WebGL accents in hero / venture pages. Performance-budgeted (bundle weight reviewed before merge). |
| **Lenis** | Smooth scroll, accessibility-aware. |

### 4.2 Backend & data

| Choice | Why |
|---|---|
| **Vercel (Fluid Compute)** | Hosting, edge, observability. Default. |
| **Neon Postgres** (via Vercel Marketplace) | Serverless Postgres, branching for preview deploys. The right primitive for both content and transactional Kanban data. |
| **Drizzle ORM** | TypeScript-first, edge-compatible, no runtime overhead. Migrations checked into Git. |
| **Payload CMS 3** (Next.js-native) | Headless CMS for news/articles/ventures. Lives in the same Next.js app, same Postgres database. Non-engineers publish via `/admin`. |
| **Clerk** (Vercel Marketplace native) | Auth for `/app`. RBAC, organizations, magic-link, passkeys. Battle-tested; building auth ourselves is a tax we don't need to pay. |
| **Vercel Blob** | File/attachment storage for Kanban cards and CMS media. |
| **Liveblocks** | Real-time collaboration for the Kanban: presence, cursors, optimistic CRDT-style updates. The right primitive — building this on raw websockets is months of work. |
| **dnd-kit** | Modern, accessible drag-and-drop. The only acceptable choice in 2026. |
| **Resend** | Transactional email (contact forms, magic links if Clerk doesn't cover, investor data-room requests). |
| **Vercel AI Gateway** | Any AI feature (smart search over articles, board summarization in v2) routes through the gateway — provider portability, observability, cost tracking from day one. |

### 4.3 Quality & operations

| Choice | Why |
|---|---|
| **PostHog** | Product analytics + session replay. Self-hosted-feel without the ops burden. |
| **Sentry** | Error tracking & performance. Already in our toolkit. |
| **Vercel Observability** | Logs, traces, function metrics. |
| **Vitest + Playwright** | Unit + E2E. Playwright covers the Kanban interactions properly. |
| **Biome** | Lint + format in one tool, faster than ESLint+Prettier. |
| **GitHub Actions** | CI: typecheck, lint, test, build per PR. Vercel handles deploys. |

### 4.4 What we are explicitly NOT using (and why)

- **Edge functions for app code** — Fluid Compute is faster and gives us full Node.js. Edge is reserved for routing middleware only.
- **A separate Express/Hono backend** — overkill. Next.js Route Handlers + Server Actions + Drizzle is the right fit until proven otherwise.
- **Sanity / Contentful** — Payload keeps content in our own Postgres, no third-party CMS subscription, no API rate limits.
- **Auth0** — Clerk has better DX and native Vercel Marketplace provisioning.
- **Redux / Zustand for global state** — Server Components + Liveblocks rooms cover us. Adding a global store is a smell until proven necessary.

---

## 5. Design language

The site is a *proof of execution*. The design language must reflect that.

- **Visual fidelity:** Retina-and-beyond. All raster assets exported at 2x minimum, AVIF/WebP with fallbacks, no JPEG above the fold.
- **Typography:** Variable fonts only. One serif display + one geometric sans + one mono. (Specifics chosen during brand foundation phase.)
- **Motion:** Animation is intentional and reduced-motion-respecting (`prefers-reduced-motion`). Everything has an off-switch.
- **Performance budget:** LCP < 1.5s on cable, INP < 200ms, CLS < 0.05. WebGL hero is conditionally loaded — never blocks LCP.
- **Accessibility:** WCAG 2.2 AA minimum. Keyboard-first. Screen-reader tested. Animation-driven content always has a static reading path.
- **Dark mode:** Default. Light mode optional, brand-tuned (not just an inverted palette).

---

## 6. Data model — high level

```
users           id, clerk_id, role, name, email, avatar_url, created_at
ventures        id, slug, name, stage, sector, hero_media, body, links_json, status, created_at
articles        id, slug, title, excerpt, body, author_id, published_at, tags
investor_inquiries  id, name, email, accreditation, message, venture_id (nullable), created_at
boards          id, name, venture_id (nullable), created_by, created_at
columns         id, board_id, name, position
cards           id, column_id, position, title, description, assignee_id, due_date, labels, created_by, created_at, updated_at
card_comments   id, card_id, author_id, body, created_at
card_attachments id, card_id, blob_url, filename, mime, size, uploaded_by, created_at
activity_log    id, board_id, card_id (nullable), actor_id, verb, payload_json, created_at
```

All managed via Drizzle migrations in `/db/migrations`. No raw SQL in app code.

---

## 7. Build phases (sequenced by dependency, not by calendar)

1. **Foundation** — repo init, Next.js 16 scaffold, Tailwind, shadcn, Biome, CI, Vercel link, Neon link, Clerk link, env var management.
2. **Brand & design tokens** — typography, color, motion primitives, base components.
3. **Marketing site** — landing, about, what we do, ventures (static placeholder data), invest, contact. Animations land here.
4. **CMS wiring** — Payload integrated, ventures + articles managed via `/admin`, ISR / Cache Components on content routes.
5. **Auth shell** — Clerk integrated, `/login`, `/app` layout, role-based middleware.
6. **Studio OS — boards CRUD** — Drizzle schemas, server actions, board/column/card creation, basic drag-drop with dnd-kit, optimistic updates.
7. **Studio OS — collaboration** — Liveblocks rooms per board, presence, real-time card updates, comments, attachments.
8. **Hardening** — accessibility audit, performance audit, Lighthouse to 95+, Sentry alerts wired, PostHog dashboards.
9. **Launch** — production cut-over, DNS, post-launch monitoring window.

Each phase is a verifiable checkpoint, not a calendar slot.

---

## 8. Risks & how we'll handle them

| Risk | Mitigation |
|---|---|
| Animation work bloats bundle, kills LCP | Hard performance budget enforced in CI. WebGL/heavy libs lazy-loaded behind viewport guards. |
| Payload + Next.js 16 integration friction | Reference: known-good stack from Drake's Decoded project. Same patterns, same migrations approach. |
| Real-time Kanban edge cases (offline, reconnect, conflict) | Liveblocks handles the hard parts. We test reconnect flow explicitly in Playwright. |
| Compliance on `/invest` (securities solicitation) | Copy reviewed by counsel before launch. Default state is "request access," not "buy now." |
| Scope creep on Studio OS into "we're building Monday" | v1 feature list above is the contract. v2 features tracked but firewalled. |
| Brand identity not yet locked | Brand foundation phase precedes marketing site phase — no shipping pages with placeholder branding. |

---

## 9. Definition of done — public site v1

- All routes in §2.1 deployed to production.
- Lighthouse 95+ on Performance, Accessibility, Best Practices, SEO across all marketing pages.
- CMS-managed content for ventures + articles, editable by non-engineers.
- Reduced-motion path validated for every animated section.
- Contact form delivers to correct internal route based on inquiry type.
- No console errors, no Sentry errors in the first 48 hours of production traffic.

## 10. Definition of done — Studio OS v1

- Authenticated team members can create boards, columns, cards.
- Two users on the same board see each other's changes within 500ms.
- Drag-drop works with mouse, touch, and keyboard.
- Page reload preserves exact board state (no "lost a card" bugs).
- Activity log records every state change.
- Read-only share link works for venture observers.
- E2E Playwright tests cover: board creation, card lifecycle, multi-user drag-drop, reconnect-after-disconnect.

---

## 11. Operating principles for this codebase

1. **Strict TypeScript from day one.** No `any`, no `// @ts-ignore` without a comment explaining the half-life.
2. **Server Components by default.** Drop to Client Components only when interactivity demands it.
3. **Server Actions over API routes** for internal mutations. Route Handlers only for third-party webhooks.
4. **Database migrations are checked in.** No "I ran a manual SQL on prod" stories.
5. **No silent fallbacks.** Errors surface. Loud failures are cheaper than quiet ones.
6. **Archive, never delete.** Deprecated code moves to `_archive_DO_NOT_USE/`, doesn't get rm'd.
7. **Every PR has a verification gate.** CI must pass. Author must state how they tested.
8. **Animation has an off-switch.** `prefers-reduced-motion` is honored everywhere.
9. **Accessibility is not a phase.** It is a per-PR checklist.
10. **Cost-aware defaults.** Token usage, function invocations, blob storage — we account for the bill, not just the feature.

---

## 12. Open questions (to resolve before phase 1)

- Domain: confirmed `elysiumlabs.com` or alternative?
- Brand assets: existing wordmark / palette, or building from scratch?
- Launch ventures list: which ventures are public-facing at launch vs. stealth?
- LP/investor compliance language: who owns review (in-house, outside counsel)?
- Studio OS launch users: how many seats day one?

These don't block the foundation phase but block content phases.

---

*This document is the contract between the founders and the build. If a feature isn't in here, it isn't in v1. If it is in here, it ships.*
