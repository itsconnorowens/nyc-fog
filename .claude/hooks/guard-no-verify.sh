#!/usr/bin/env bash
# PreToolUse(Bash) guard: block `git ... --no-verify`, which bypasses the gitleaks secret
# scan + commit/push hooks (pre-push was decoupled deliberately, not so it could be skipped).
# Fail-OPEN on internal error.
input="$(cat)"
cmd="$(printf '%s' "$input" | jq -r '.tool_input.command // ""' 2>/dev/null)" || exit 0
[ -z "$cmd" ] && exit 0

if echo "$cmd" | grep -Eq '(^|[^[:alnum:]])git([^[:alnum:]]|$)' \
   && echo "$cmd" | grep -Eq '(^|[[:space:]])--no-verify([[:space:]]|=|$)'; then
  reason="Blocked: --no-verify bypasses the gitleaks secret scan and git hooks. Fix the failing hook instead of skipping it; if a hook is genuinely wrong, raise it rather than working around it (rules 05 / git hygiene)."
  jq -nc --arg r "$reason" '{hookSpecificOutput:{hookEventName:"PreToolUse",permissionDecision:"deny",permissionDecisionReason:$r}}' 2>/dev/null
  exit 0
fi
exit 0
