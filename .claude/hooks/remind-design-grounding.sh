#!/usr/bin/env bash
# PostToolUse(Edit|Write) hook: when a NEW UI file first appears, hand the model this
# repo's design-grounding rule at the moment it applies.
#
# WHY: AI-generated design converges on a competent average, and a competent average is
# exactly wrong for a game — the whole point is that it feels like something. CLAUDE.md
# therefore requires reading docs/design/pattern-library.md, and harvesting via the Mobbin
# MCP connector when the pattern is not yet recorded, BEFORE a new surface gets built. A
# rule nobody is reminded of at the moment it applies is a rule that quietly decays.
#
# THE OUTPUT FIELD IS THE AUDIENCE. This emits `hookSpecificOutput.additionalContext`,
# which enters the MODEL's context. `systemMessage` is documented as "warning message shown
# to the user" — the model never sees it — so a hook that instructs the agent while
# emitting systemMessage instructs nobody. (That defect shipped for months in the sibling
# repo; do not reintroduce it here.) PostToolUse is chosen so the reminder lands mid-turn,
# while the surface is still being written and can still change.
#
# PREDICATE: a touched path is a UI file that git does not yet track. An UNTRACKED UI file
# is a surface that has never existed — i.e. a design decision not yet made. Committing it
# discharges the reminder, so this cannot nag forever.
#
# WHAT IT DELIBERATELY CANNOT SEE: edits to files that already exist. It cannot distinguish
# an improvised redesign from a typo fix, and a guard that fires on everything gets ignored
# — so it stays silent there. Grounding an existing surface's redesign is on the human and
# on CLAUDE.md, not on this hook. Do not "improve" it by widening the predicate.
#
# MATCHER NOTE: this hook must be wired to `Edit|Write|NotebookEdit|mcp__plugin_woz_code__Edit`.
# Claude Code treats the matcher as a list of EXACT tool names, so a matcher of "Edit|Write"
# never matches the MCP edit tool that agents here actually use — a guard wired to a tool
# nobody calls is not a guard.
#
# Fail-OPEN on every path; never blocks the tool.

set -uo pipefail
command -v jq  >/dev/null 2>&1 || exit 0
command -v git >/dev/null 2>&1 || exit 0

input=""
[ -t 0 ] || input="$(cat 2>/dev/null)"
[ -n "$input" ] || exit 0

cwd="$(printf '%s' "$input" | jq -r '.cwd // empty' 2>/dev/null)"
[ -n "$cwd" ] || cwd="${CLAUDE_PROJECT_DIR:-.}"
cd "$cwd" 2>/dev/null || exit 0
git rev-parse --git-dir >/dev/null 2>&1 || exit 0

# Both tool shapes: the host's Edit/Write use `file_path`; the MCP edit tool batches under
# `edits[]`. A path may carry a `#line-range` or `#cell=` suffix, so strip from the `#`.
paths="$(printf '%s' "$input" | jq -r '
  [ (.tool_input.file_path // empty) ]
  + [ ((.tool_input.edits // [])[] | .file_path // empty) ]
  | .[] | select(length > 0)
' 2>/dev/null | sed 's/#.*$//')"
[ -n "$paths" ] || exit 0

repo_root="$(git rev-parse --show-toplevel 2>/dev/null)" || exit 0

hit=""
while IFS= read -r p; do
  [ -n "$p" ] || continue
  # Normalise to a repo-relative path so the pattern below can anchor.
  case "$p" in
    /*) rel="${p#"$repo_root"/}" ;;
    *)  rel="$p" ;;
  esac
  case "$rel" in /*) continue ;; esac   # outside the repo entirely

  # UI surfaces only.
  printf '%s' "$rel" | grep -Eq '^src/(components|app)/.*\.tsx$' || continue

  # NEW only: tracked files are already-made decisions.
  git ls-files --error-unmatch "$rel" >/dev/null 2>&1 && continue

  hit="$rel"
  break
done <<EOF
$paths
EOF

[ -n "$hit" ] || exit 0

# Debounce per path, so writing one component over several edits nudges once.
slug="$(printf '%s' "$hit" | tr '/.' '--')"
marker="$(git rev-parse --git-path "design-nudge-${slug}" 2>/dev/null)"
mtime() { stat -f %m "$1" 2>/dev/null || stat -c %Y "$1" 2>/dev/null || echo 0; }
now="$(date +%s 2>/dev/null || echo 0)"
win="${DESIGN_NUDGE_DEBOUNCE_SECONDS:-14400}"
case "${win}" in '' | *[!0-9]*) win=14400 ;; esac
if [ -n "$marker" ] && [ -f "$marker" ]; then
  [ $(( now - $(mtime "$marker") )) -lt "$win" ] && exit 0
fi
[ -n "$marker" ] && : > "$marker" 2>/dev/null || true

msg="Design grounding: '${hit}' is a new UI surface, so its design decision has not been made yet. Per CLAUDE.md this repo does not invent surfaces from first principles — AI design converges on a competent average, which is the wrong answer for a game.

Before going further: read docs/design/pattern-library.md and the relevant docs/design/patterns/*.md. If the pattern is already recorded, cite the entry and build. If it is not, harvest it with the Mobbin MCP connector (search_screens / search_flows) — describe ONE screen in plain language with its concrete elements; rewrite a weak query rather than raising the limit — then write the entry in THIS session, because the images are not re-inspectable later. The two fields that matter are 'we took' and 'we adapted / rejected'.

If you have already done this for this surface, say which entry you used and carry on."

jq -nc --arg m "$msg" '{hookSpecificOutput:{hookEventName:"PostToolUse",additionalContext:$m}}' 2>/dev/null
exit 0
