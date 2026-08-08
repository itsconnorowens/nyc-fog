#!/usr/bin/env bash
# Stop hook: when source has changed since the last successful build, hand the turn back to the
# agent so it can actually run the build before the work is called done (CLAUDE.md verification
# policy). Fail-OPEN/silent on any error.
#
# TWO DEFECTS FIXED 2026-08-07 — both of which made this hook worse than useless.
#
# 1. IT TALKED TO NOBODY. It emitted `systemMessage`, which Claude Code documents as "Warning
#    message shown to the user" — the model never saw it — and it fired on `Stop`, after the turn
#    had already ended. So the one reminder about verification could not change the run it was
#    about. It now emits `hookSpecificOutput.additionalContext`, which on `Stop` is model-visible
#    AND continues the turn, so the agent gets the turn back and can run the build. That is a
#    feature at `Stop` specifically: "you are about to finish without building" is exactly a
#    turn-completion concern. (It is NOT an edit-time concern, which is why this hook stayed on
#    Stop while remind-tenancy-guards.sh moved to PostToolUse.)
#
# 2. ITS PREDICATE COULD NOT BE DISCHARGED. The old condition was just "uncommitted .ts/.tsx or
#    schema.prisma exists" (`git diff --name-only HEAD`). Running `npm run build` does not commit
#    anything, so the condition stayed TRUE forever after the agent did exactly what was asked.
#    As a mere systemMessage that was noise; as turn-continuing additionalContext it would have
#    been an infinite loop — continue, "I already built", stop, continue — walking the
#    8-continuation cap on every session end. The predicate is now RECEIPT-BASED: it fires only
#    when the newest changed source file is NEWER than the last successful build. Running the
#    build discharges it. That single change is what makes turn-continuation safe here.
#
# LOOP SAFETY, belt and braces: we also suppress when `stop_hook_active` is true (the harness sets
# it once the turn is already continuing because of a Stop hook), so at most ONE continuation is
# requested per session end even if the build fails or the receipt never updates.

set -uo pipefail
command -v git >/dev/null 2>&1 || exit 0
command -v jq  >/dev/null 2>&1 || exit 0

# stdin carries `cwd` and `stop_hook_active`. Guard the read so a tty invocation can't block.
input=""
[ -t 0 ] || input="$(cat 2>/dev/null)"

# HARD LOOP GUARD — if the turn is already continuing because of a Stop hook, say nothing.
if [ -n "$input" ]; then
  active="$(printf '%s' "$input" | jq -r '.stop_hook_active // false' 2>/dev/null)"
  [ "$active" = "true" ] && exit 0
fi

cwd=""
[ -n "$input" ] && cwd="$(printf '%s' "$input" | jq -r '.cwd // empty' 2>/dev/null)"
[ -n "$cwd" ] || cwd="${CLAUDE_PROJECT_DIR:-.}"
cd "$cwd" 2>/dev/null || exit 0
git rev-parse --git-dir >/dev/null 2>&1 || exit 0

# Changed source that a build would actually cover.
changed="$(git diff --name-only HEAD 2>/dev/null | grep -E '^src/.*\.(ts|tsx)$')" || exit 0
[ -z "$changed" ] && exit 0

mtime() { stat -f %m "$1" 2>/dev/null || stat -c %Y "$1" 2>/dev/null || echo 0; }

# THE RECEIPT. `.next/BUILD_ID` is rewritten by every successful `next build`, which is what both
# `npm run build` runs. No receipt at all => never built => fire.
receipt=".next/BUILD_ID"
built=0
[ -f "$receipt" ] && built="$(mtime "$receipt")"
case "${built:-}" in '' | *[!0-9]*) built=0 ;; esac

# Newest mtime among the changed files. A file deleted on disk stats as 0 and is skipped.
newest=0
while IFS= read -r f; do
  [ -n "$f" ] && [ -f "$f" ] || continue
  m="$(mtime "$f")"
  case "${m:-}" in '' | *[!0-9]*) continue ;; esac
  [ "$m" -gt "$newest" ] && newest="$m"
done <<EOF
$changed
EOF
[ "$newest" -gt 0 ] || exit 0

# DISCHARGED: the last build is at least as new as the newest change. Stay silent.
[ "$newest" -le "$built" ] && exit 0

n="$(printf '%s\n' "$changed" | grep -c . 2>/dev/null)" || n="some"
if [ "$built" -eq 0 ]; then
  why="no successful build has run in this worktree yet (no .next/BUILD_ID)"
else
  why="the newest change is $(( (newest - built) / 60 )) minute(s) newer than the last successful build"
fi

msg="Verification owed before this work is called done: ${n} uncommitted TypeScript file(s) changed and ${why}. Run 'npm run typecheck && npm test && npm run build' and confirm it exits 0 — CLAUDE.md's verification policy. If the change touched anything visual, also look at it (dev server + screenshot); a green build says nothing about whether a surface renders correctly. If you have a reason not to verify now (mid-refactor, work intentionally incomplete, handing off), say so explicitly and stop; do not silently skip it, and do not claim the work is verified."

# additionalContext on Stop: model-visible AND continues the turn, so the agent can act on it.
jq -nc --arg m "$msg" '{hookSpecificOutput:{hookEventName:"Stop",additionalContext:$m}}' 2>/dev/null
exit 0
