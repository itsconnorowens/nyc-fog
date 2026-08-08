# nyc-fog

A fog-of-war exploration game for New York City.

The city opens dark. Answer a place-based challenge — a landmark, a subway line, a park, a
bit of history — and the fog burns off that neighborhood permanently, in full colour.
A single stat tracks how much of the city you have revealed. Newly revealed territory
unlocks challenges in geographically **adjacent** neighborhoods, so the map spreads outward
from wherever you started.

The map is the progress bar. There is no score.

> **Status: Wave 0.** Scaffolding, guardrails, and CI only — there is no map and no game
> yet. See [`docs/`](docs/) and the roadmap in the sibling repo.

## Stack

Next.js (App Router) · TypeScript · Tailwind 4 · MapLibre GL JS · Protomaps · Vitest

No API keys, no database, no accounts. The whole thing is static plus `localStorage`, which
is what keeps it free to run and safe to open-source.

Geographic and factual data from [NYC Open Data](https://opendata.cityofnewyork.us/).

## Develop

```bash
npm install
npm run dev
```

```bash
npm run typecheck && npm test && npm run build
```

## Deploy

Static export to **GitHub Pages**, published by
[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) on every push to `main`.
Free and unmetered on a public repo.

This is why the app must stay statically exportable: no API routes, no server actions, no
SSR. Adding one fails the export build rather than degrading quietly.

## Layout

```
src/lib/game/      pure rules core — property-tested, no React or DOM
src/components/    the shell — rendering, map, fog
docs/design/       pattern library: how other products solved these problems
.claude/           agent guardrails (hooks, lean MCP surface)
```

The split between the first two is deliberate and enforced by a test. See
[`CLAUDE.md`](CLAUDE.md).
