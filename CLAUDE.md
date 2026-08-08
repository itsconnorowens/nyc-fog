# CLAUDE.md — nyc-fog

A fog-of-war exploration game for New York City. The city opens dark; answering a
place-based challenge burns the fog off that neighborhood permanently, in full colour.
Progress is territory, not a score.

**This is a side project.** No users, no customers, no deadline, no client data.
Optimise for craft and enjoyment, not throughput. If a step feels like enterprise
ceremony, it probably is — this repo deliberately has no merge queue, no CodeRabbit,
no E2E suite, and no migration discipline.

---

## Hard rules

### 1. This repo is public, and it has no secrets

There are **no API keys anywhere in this project, and that is load-bearing** — it is
what makes a public repo safe and free. MapLibre needs no token. The Protomaps basemap
is a static file. NYC Open Data needs no auth.

**Any change that introduces an API key, token, or credential stops and asks.** It
reopens the repo-visibility decision, which was made deliberately (public repos get
unlimited free GitHub Actions minutes; the private alternative bills into an
already-exhausted account-wide pool). It is not a detail to wave through.

### 2. Never touch Orchestrator

`~/dev/orchestrator` is a separate product holding real client PII. This repo must never
import from it, write to it, read its `.env*`, or share its database. The reverse is
equally true. They are siblings, not relatives.

What they genuinely share is the Anthropic account rate limit, the GitHub billing
account, and this laptop's ports. So: **never run an agent fleet here while one is
running in Orchestrator** — sequence them, or both estates get 429s.

### 3. No database

State lives in `localStorage`. There is no Postgres, no Prisma, no auth, no server-side
persistence. This is not a limitation to route around — it is what keeps the project
free, keeps it off the contended `:5432` port, and keeps the whole thing deployable as
static output. Adding a database is a roadmap decision, not an implementation detail.

---

## The oracle split — always know which side you are on

The codebase has two halves with **completely different standards of proof**. Getting
this wrong in either direction is the main way this project could go bad.

| | `src/lib/game/` — the rules core | `src/components/`, `src/app/` — the shell |
| --- | --- | --- |
| Contains | Pure functions. Reveal sets, the adjacency graph, unlock predicates, scoring, seeded selection. | Rendering, the map, fog, animation, layout, copy. |
| Oracle | **Strong.** Real invariants, property-tested. | **None.** "Is this fun" and "does this look right" cannot be automated. |
| Posture | **Move fast.** Refactor freely; the suite will catch you. | **Move deliberately.** A human looks at it. Timebox polish. |
| Proof of done | The suite is green *and* can fail (see below). | A screenshot, and someone's judgement. |

**The core must not import from the shell.** No React, no DOM, no `next/*`, no browser
globals in `src/lib/game/`. A guard test enforces this — if you find yourself wanting to
relax it, you are about to put a rule inside a component, which is where rules go to die.

**A green suite that cannot fail is not an oracle.** When you add an invariant, break the
implementation on purpose once and confirm the test goes red. A property test that passes
against a deliberately broken function is worse than no test: it manufactures confidence.

---

## Design is grounded, not improvised

**This is the standing instruction for this repo, and it outranks moving quickly.**
AI-generated design converges on a competent average. That average is exactly wrong for a
game, where the whole point is that it feels like something.

So: **do not invent a UI surface from first principles.** Before building any new screen,
panel, card, control, or state:

1. **Read [`docs/design/pattern-library.md`](docs/design/pattern-library.md) first** and the
   relevant `docs/design/patterns/*.md`. The pattern may already be recorded — cite the
   entry and move on rather than re-harvesting ground we already covered.
2. **If it is not recorded, harvest it.** Mobbin is available in-session via its MCP
   connector: `search_screens` (one screen), `search_flows` (a journey), `search_sections`.
   Describe **one** screen in plain language with the concrete elements and how they relate.
   Cost tracks query *precision*, not `limit` — a vague query at `limit: 3` costs what a
   precise one does and returns near-misses, so **rewrite a bad query rather than raising
   the limit.** Name a specific app only to confirm a hunch you already have; naming one
   otherwise forecloses the surprise, which is most of the value.
3. **Write the entry** in the same session you searched — the images are not re-inspectable
   later, and the screenshot was never the artifact. The decision is.
4. **Then build.**

The two fields that carry the value are **what we took** and **what we adapted or
rejected**. If you catch yourself writing "took it wholesale," look once more for the seam.

A `PostToolUse` hook fires when a new UI file appears and reminds you of this. It is a
prompt to think, not a box to tick — and it can only see *new files*, so it will never
catch an improvised redesign of an existing one. That part is on you.

---

## Stack

- **Next.js (App Router) + TypeScript + Tailwind 4** — same shape as the sibling repo, so
  every reflex transfers.
- **MapLibre GL JS** — open source, no token. Not Mapbox.
- **Protomaps `.pmtiles`** — the basemap as a single file over HTTP range requests. No map
  API, no rate limit, no key. ⚠️ Extract size is **unmeasured** — measure before committing
  it to git; it may need to live on Blob/R2 instead.
- **NYC Open Data** — NTA 2020 boundaries, subway stations, LPC landmarks, parks.
- **Vitest** for tests.

## Deploy

**Static export → GitHub Pages**, on every push to `main`. Free and unmetered because the
repo is public.

The original plan was a personal Vercel Hobby account; Vercel has since migrated personal
accounts so they cannot host projects, which would have forced this into the shared
`Con Codes` team and its on-demand budget — exactly the coupling we were avoiding. Static
export is the better fit anyway, since the app was already designed to be client-only.

**The constraint that follows:** no API routes, no server actions, no SSR, no middleware.
`output: "export"` fails the build on any of them rather than degrading quietly, which is
the behaviour we want. Needing one is a hosting decision to raise, not a thing to work
around.

## Verification

Before calling anything done:

```bash
npm run typecheck && npm test && npm run build
```

A `Stop` hook notices when source changed more recently than the last successful build and
hands the turn back so it can actually be run. Running the build discharges it.

For anything visual, **look at it** — start the dev server and take a screenshot. Never
ask the human to check something you could have checked yourself.

## Conventions

- Conventional Commits (`type(scope): description`).
- Never `--no-verify` (a hook blocks it).
- Uncommitted work is snapshotted to `refs/wip-snapshots/<branch>` on session end. Recover
  with `git for-each-ref refs/wip-snapshots`.
- Keep `.claude/mcp.json` tiny. Every enabled MCP server's schemas cost baseline tokens on
  **every** request and contribute to rate-limit throttling.
