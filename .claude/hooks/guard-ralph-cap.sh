#!/bin/bash
# guard-ralph-cap.sh — auto-bound any ralph-loop so the operator never has to pass
# --max-iterations by hand. An unbounded ralph loop (max_iterations: 0) re-feeds a
# growing transcript every turn with no human pacing — a request-rate amplifier that
# contributes to Anthropic burst throttling. This rewrites an unbounded loop's cap to
# RALPH_MAX_ITERATIONS_CAP (default 25) the first time it is seen; the ralph-loop
# plugin's own stop hook then enforces that cap natively. Idempotent + fail-open:
# any error exits 0 so it can never brick a session.

set -uo pipefail

STATE=".claude/ralph-loop.local.md"
[ -f "$STATE" ] || exit 0

CAP="${RALPH_MAX_ITERATIONS_CAP:-25}"
case "$CAP" in
  '' | *[!0-9]*) exit 0 ;; # non-numeric override — do nothing
esac
[ "$CAP" -gt 0 ] || exit 0

MAXIT=$(grep -m1 '^max_iterations:' "$STATE" 2>/dev/null | sed 's/max_iterations:[[:space:]]*//' | tr -d '[:space:]')

if [ "$MAXIT" = "0" ]; then
  TMP="${STATE}.cap.$$"
  if sed "s/^max_iterations:.*/max_iterations: $CAP/" "$STATE" >"$TMP" 2>/dev/null; then
    mv "$TMP" "$STATE" 2>/dev/null || rm -f "$TMP" 2>/dev/null
    echo "🔒 Ralph auto-cap: bounded this unlimited loop to $CAP iterations (override via RALPH_MAX_ITERATIONS_CAP)." >&2
  else
    rm -f "$TMP" 2>/dev/null
  fi
fi

exit 0
