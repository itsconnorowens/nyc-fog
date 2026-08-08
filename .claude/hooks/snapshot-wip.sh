#!/usr/bin/env bash
# snapshot-wip.sh — preserve uncommitted work so it can never be orphaned.
#
# WHY: the 2026-07-12 worktree cleanup found dozens of dormant worktrees holding
# uncommitted — and worse, UNTRACKED — work (8 unique strategy docs that existed on no
# branch and are NOT reflog-recoverable). A session that ends or is abandoned with dirty
# work strands it invisibly. This snapshots that work to a local ref on every session end
# (and, debounced, mid-session) so it survives worktree removal and can be recovered.
#
# NON-DESTRUCTIVE: uses a throwaway temp index + commit-tree, so it never touches the
# working tree or the real index (safe even if a session is live). NO push — local ref
# only (refs/wip-snapshots/<branch>); the ref's reflog keeps every snapshot's history.
# Fail-OPEN, never blocks. Recover with:
#   git for-each-ref refs/wip-snapshots        # list snapshots
#   git log --stat refs/wip-snapshots/<branch> # inspect
#   git stash apply / git checkout <sha> -- <path>   OR   git worktree add /tmp/x <sha>
#
# Wired to SessionEnd (always) and Stop (with --debounce, ~once/20min) in settings.json.

set -uo pipefail
command -v git >/dev/null 2>&1 || exit 0

# cwd comes from the hook's stdin JSON (SessionEnd/Stop both provide it); fall back to env.
input=""
[ -t 0 ] || input="$(cat 2>/dev/null)"
cwd=""
if [ -n "$input" ] && command -v jq >/dev/null 2>&1; then
  cwd="$(printf '%s' "$input" | jq -r '.cwd // empty' 2>/dev/null)"
fi
[ -n "$cwd" ] || cwd="${CLAUDE_PROJECT_DIR:-.}"
cd "$cwd" 2>/dev/null || exit 0
git rev-parse --git-dir >/dev/null 2>&1 || exit 0

branch="$(git rev-parse --abbrev-ref HEAD 2>/dev/null)"
case "$branch" in main | master | develop | HEAD | "") exit 0 ;; esac

# Debounce (Stop invocation only): at most one snapshot per window per branch.
if [ "${1:-}" = "--debounce" ]; then
  slug="$(printf '%s' "$branch" | tr '/' '-')"
  marker="$(git rev-parse --git-path "wip-snapshot-${slug}" 2>/dev/null)"
  now="$(date +%s 2>/dev/null || echo 0)"
  win="${WIP_SNAPSHOT_DEBOUNCE_SECONDS:-1200}"
  mtime() { stat -f %m "$1" 2>/dev/null || stat -c %Y "$1" 2>/dev/null || echo 0; }
  if [ -n "$marker" ] && [ -f "$marker" ]; then
    [ $(( now - $(mtime "$marker") )) -lt "$win" ] && exit 0
  fi
fi

# Any uncommitted work? tracked mods (-uno, fast) or untracked (ls-files respects
# directory ignores, so it skips node_modules/.codex/.agents).
dirty="$(git status --porcelain -uno 2>/dev/null | grep -c .)" || dirty=0
unt="$(git ls-files --others --exclude-standard 2>/dev/null | grep -c .)" || unt=0
case "${dirty}${unt}" in *[!0-9]*) exit 0 ;; esac
[ "$dirty" -eq 0 ] && [ "$unt" -eq 0 ] && exit 0

# Non-destructive snapshot: temp index seeded from HEAD, stage everything, write a tree,
# commit it parented on HEAD. Never touches the real index or working tree.
tmpidx="$(mktemp 2>/dev/null)" || exit 0
GIT_INDEX_FILE="$tmpidx" git read-tree HEAD 2>/dev/null
GIT_INDEX_FILE="$tmpidx" git add -A 2>/dev/null
tree="$(GIT_INDEX_FILE="$tmpidx" git write-tree 2>/dev/null)"
rm -f "$tmpidx"
[ -n "$tree" ] || exit 0
head="$(git rev-parse HEAD 2>/dev/null)"
[ -n "$head" ] || exit 0

# Skip if nothing changed vs the last snapshot (idempotent — keeps the reflog clean).
last="$(git rev-parse -q --verify "refs/wip-snapshots/${branch}^{tree}" 2>/dev/null || true)"
[ -n "$last" ] && [ "$last" = "$tree" ] && exit 0

reason="snapshot"
if [ -n "$input" ] && command -v jq >/dev/null 2>&1; then
  reason="$(printf '%s' "$input" | jq -r '.hook_event_name // .reason // "snapshot"' 2>/dev/null)"
fi
stamp="$(date +%Y-%m-%dT%H:%M:%S 2>/dev/null || echo unknown)"
commit="$(git commit-tree "$tree" -p "$head" -m "wip-snapshot(${reason}): ${branch} @ ${stamp} (${dirty} mod, ${unt} untracked)" 2>/dev/null)"
[ -n "$commit" ] || exit 0
git update-ref "refs/wip-snapshots/${branch}" "$commit" 2>/dev/null

# Refresh the debounce marker after a real snapshot.
if [ "${1:-}" = "--debounce" ] && [ -n "${marker:-}" ]; then : > "$marker" 2>/dev/null || true; fi
exit 0
