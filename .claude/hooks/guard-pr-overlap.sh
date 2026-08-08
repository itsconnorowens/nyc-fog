#!/usr/bin/env bash
# PreToolUse(Bash) hook (advisory): when a command looks like `gh pr create`, warn if any
# ALREADY-OPEN PR touches a file this branch also changes.
#
# Why: parallel agent sessions each check only `origin/main` before branching, which is
# blind to in-flight work on other branches. On 2026-07-25 two sessions did the identical
# ADR-027 operator cleanup and opened duplicate PRs #1659 / #1660 two minutes apart (four
# identical files); a human had to adjudicate and close one. Same class as the
# `branch-parked-docs-invisible-to-triage` memory: branch-parked work is invisible to
# anything that reads only main.
#
# ADVISORY ONLY — always exits 0, only ever emits a systemMessage, never denies. Overlap
# is a legitimate state for stacked or genuinely parallel PRs, so this cannot be a block.
# Fail-OPEN on every error path (no gh/jq/git, logged out, offline, not a repo, no
# origin/main): a guard that hard-fails on a flaky `gh` call is worse than no guard.
set -uo pipefail

# Read stdin with a bash redirection (not `cat`) so the fail-open paths below need no
# external binary beyond the interpreter itself.
input="$(</dev/stdin)"
command -v jq >/dev/null 2>&1 || exit 0
cmd="$(printf '%s' "$input" | jq -r '.tool_input.command // empty' 2>/dev/null)"
[ -n "$cmd" ] || exit 0

# Only `gh pr create` — not `gh pr list/view/merge`. Matched with bash's builtin =~ rather
# than grep so that the "is this even my event" path spawns no external process at all.
gh_pr_create_re='(^|[^[:alnum:]-])gh([[:space:]]+[^[:space:]]+)*[[:space:]]+pr[[:space:]]+create([[:space:]]|$)'
[[ $cmd =~ $gh_pr_create_re ]] || exit 0

command -v gh >/dev/null 2>&1 || exit 0
command -v git >/dev/null 2>&1 || exit 0

dir="$(printf '%s' "$input" | jq -r '.cwd // empty' 2>/dev/null)"
[ -n "$dir" ] || dir="${CLAUDE_PROJECT_DIR:-$PWD}"
cd "$dir" 2>/dev/null || exit 0
git rev-parse --is-inside-work-tree >/dev/null 2>&1 || exit 0

# Base ref must already exist locally — never fetch from a hook (slow, and offline must be a no-op).
git rev-parse --verify --quiet origin/main >/dev/null 2>&1 || exit 0

branch="$(git rev-parse --abbrev-ref HEAD 2>/dev/null)" || exit 0
[ -n "$branch" ] && [ "$branch" != "HEAD" ] && [ "$branch" != "main" ] || exit 0

# Files this branch would change, relative to the merge-base with main.
changed="$(git diff --name-only origin/main...HEAD 2>/dev/null)" || exit 0
[ -n "$changed" ] || exit 0

# `--json files` costs one extra API call per PR; cap the list so the hook stays inside its timeout.
prs="$(gh pr list --state open --limit 50 --json number,title,headRefName,files 2>/dev/null)" || exit 0
[ -n "$prs" ] || exit 0

# Exclude any PR already targeting THIS head branch (re-running `gh pr create` on your own branch).
report="$(printf '%s' "$prs" | jq -r --arg changed "$changed" --arg br "$branch" '
  ($changed | split("\n") | map(select(length > 0))) as $mine
  | map(select(.headRefName != $br))
  | map({number, title, headRefName, overlap: ((.files // []) | map(.path) | map(select(. as $p | $mine | index($p))))})
  | map(select((.overlap | length) > 0))
  | sort_by(-(.overlap | length))
  | .[]
  | "  • PR #\(.number) (\(.headRefName)) — \(.title)\n" + (.overlap | map("      \(.)") | join("\n"))
' 2>/dev/null)" || exit 0
[ -n "$report" ] || exit 0

msg="⚠️ Open-PR overlap: this branch ($branch) changes files that an already-open PR also changes.
$report

Parallel sessions branch from main and cannot see each other's in-flight work — this is how duplicate PRs #1659/#1660 happened. Before creating: read the overlapping PR(s) (\`gh pr view <n> --files\`) and confirm this is genuinely different work, not a duplicate. If it duplicates, stop and reuse/extend that PR instead. Advisory only — a stacked or legitimately parallel PR should proceed."

jq -nc --arg m "$msg" '{systemMessage:$m}' 2>/dev/null
exit 0
