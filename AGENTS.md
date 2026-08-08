# AGENTS.md

See [`CLAUDE.md`](CLAUDE.md) — it is the single source of truth for this repo and applies
to every agent, not just Claude Code.

The five things most likely to bite you, in order:

1. **No secrets, ever.** The repo is public and the zero-key design is what makes that
   safe. Introducing a credential stops and asks.
2. **Never touch `~/dev/orchestrator`.** Separate product, real client PII.
3. **Know which side of the oracle split you are on** — `src/lib/game/` is property-tested
   and safe to move fast in; everything else is human-judged and is not.
4. **Ground the design before building UI.** Read `docs/design/pattern-library.md`; harvest
   via the Mobbin MCP connector if the pattern is not recorded yet.
5. **Verify with `npm run typecheck && npm test && npm run build`** — and look at anything
   visual yourself.
