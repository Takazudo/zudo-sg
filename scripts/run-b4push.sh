#!/usr/bin/env bash
set -euo pipefail

# b4push — local quality gate run before pushing.
#
# Step order (cheap → expensive):
#   1. Format check (mdx)
#   2. Design token lint (lint:tokens)
#   3. Codegen drift check (check:z-index, check:sg-registry, check:token-manifest)
#   4. Type checking (pnpm check: engine, initializer, root, demo-ui, demo;
#      doc/ is step 11, not this command)
#   5. Unit tests (test:unit)
#   6. Build (zfb build)
#   7. Build demo (apps/demo — needed by check:links:demo and the demo-smoke e2e project)
#   8. Link check (check:links + check:links:demo)
#   9. HTML validation (check:html)
#   10. Playwright e2e (test:e2e — every project in playwright.config.ts)
#   11. Doc site (optional, separate from the root lifecycle — #649):
#       pnpm --filter @zudo-sg/doc check + build doc + check:links:doc
#   12. Manual interactive smoke (operator-driven; auto-skipped when stdin is
#       not a TTY, e.g. CI or agent-driven runs)
#
# Env overrides for non-interactive use:
#   B4PUSH_SKIP_HTML_VALIDATE=1  — skip HTML validation (step 9)
#   B4PUSH_SKIP_E2E=1            — skip Playwright smoke (step 10)
#   B4PUSH_SKIP_DOC=1            — skip the doc typecheck, build, and link check (step 11)
#   B4PUSH_SKIP_MANUAL_SMOKE=1   — force-skip the manual interactive smoke
#                                  (step 12) even in an interactive shell

START_TIME=$(date +%s)
FAILURES=()

# Single source of truth for step names — TOTAL_STEPS and each step's label
# are derived from this list instead of a hand-maintained counter, so adding
# or removing a step never needs a second edit to stay in sync.
STEPS=(
  "Format check (mdx)"
  "Design token lint (lint:tokens)"
  "Codegen drift check"
  "Type checking (pnpm check, excluding doc)"
  "Unit tests (test:unit)"
  "Build (zfb build)"
  "Build demo (apps/demo)"
  "Link check (check:links + demo)"
  "HTML validation (html-validate)"
  "Playwright smoke e2e (test:e2e)"
  "Doc site (optional): typecheck + build + link check"
  "Manual interactive smoke"
)
TOTAL_STEPS=${#STEPS[@]}
CURRENT_STEP=0

step() {
  CURRENT_STEP=$((CURRENT_STEP + 1))
  echo ""
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo "▶ Step $CURRENT_STEP/$TOTAL_STEPS: ${STEPS[$((CURRENT_STEP - 1))]}"
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
}

pass() { echo "✅ $1"; }
fail() { echo "❌ $1"; FAILURES+=("$1"); }
skip() { echo "⏭  $1 (skipped)"; }

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"

# Machine-wide queue for heavy steps, shared by every agent session on this
# machine (the owner's ~/.claude or ~/.codex copy of heavy-guard.sh). Several
# sessions running their own heavy lane at once starve memory and turn suites
# red for non-code reasons; the guard serializes them and gates on available
# memory. Absent on CI and on other people's machines → the step runs directly,
# so nothing changes for them. Nested calls are no-ops, and the exit code is
# passed through, so the pass/fail collection below is unaffected. Exit 75
# means the queue timed out and the step never ran. See
# https://github.com/Takazudo/zudo-test-wisdom/issues/396
heavy() {
  local g="${HEAVY_GUARD:-}"
  [ -n "$g" ] || for c in "$HOME/.claude/scripts/heavy-guard.sh" "$HOME/.codex/scripts/heavy-guard.sh"; do
    [ -x "$c" ] && { g="$c"; break; }
  done
  if [ -n "$g" ] && [ -z "${CI:-}" ]; then "$g" -- "$@"; else "$@"; fi
}

# ── Step 1: Format check (mdx) ────────────────────────
# Verify MDX/markdown files are formatted. The lefthook pre-commit hook
# auto-formats on commit; this step catches drifts from direct edits.
step
if (cd "$ROOT_DIR" && pnpm exec mdx-formatter --check '**/*.md' '**/*.mdx' '.claude/**/*.md'); then
  pass "Format check passed"
else
  fail "Format check"
fi

# ── Step 2: Design token lint ─────────────────────────
step
if (cd "$ROOT_DIR" && pnpm run lint:tokens); then
  pass "Design token lint passed"
else
  fail "Design token lint"
fi

# ── Step 3: Codegen drift check ───────────────────────
# Verifies generated files are in sync with their source of truth: the z-index
# block in src/styles/global.css (from src/config/z-index-tokens.ts), the story
# registry at src/styleguide/sg-registry.ts (from packages/demo-ui/src/*/*.stories.tsx,
# via the `zudo-sg gen-registry` CLI driven by zudo-sg.config.mjs — categories
# are open strings, not a generated marker block; see
# packages/demo-ui/src/stories/categories.ts), the UI token manifest (from
# packages/demo-ui/styles/{tokens,colors}.css, via `zudo-sg gen-token-manifest`),
# and the generated agent skill entries (scripts/agent-workflows).
# Catches a hand-edited generated block or a forgotten `pnpm gen:*` re-run
# before it reaches CI.
step
if (cd "$ROOT_DIR" && pnpm run check:z-index && pnpm run check:sg-registry && pnpm run check:token-manifest \
  && node scripts/agent-workflows/check.mjs && node --test scripts/agent-workflows/contract.test.mjs); then
  pass "Codegen drift check passed"
else
  fail "Codegen drift check"
fi

# ── Step 4: Type checking ─────────────────────────────
# No bare-tsc fallback here: `pnpm check` is a chain (engine, initializer,
# root zfb check, demo-ui, and demo). It does not check doc/. A root-only
# `tsc --noEmit` would silently mask a package failure, since the root
# tsconfig excludes those projects.
step
if (cd "$ROOT_DIR" && pnpm check); then
  pass "Type checking passed"
else
  fail "Type checking"
fi

# ── Step 5: Unit tests ────────────────────────────────
step
if (cd "$ROOT_DIR" && heavy pnpm test:unit); then
  pass "Unit tests passed"
else
  fail "Unit tests"
fi

# ── Step 6: Build ─────────────────────────────────────
step
if (cd "$ROOT_DIR" && heavy pnpm build); then
  pass "Build passed"
else
  fail "Build"
fi

# ── Step 7: Build demo ────────────────────────────────
# apps/demo/dist is needed by check:links:demo (step 8) and by the demo-smoke
# Playwright project (step 10's webServer).
step
if (cd "$ROOT_DIR" && heavy pnpm --filter @zudo-sg/demo build); then
  pass "Build demo passed"
else
  fail "Build demo"
fi

# ── Step 8: Link check ─────────────────────────────────
step
if (cd "$ROOT_DIR" && pnpm check:links && pnpm check:links:demo); then
  pass "Link check passed"
else
  fail "Link check"
fi

# ── Step 9: HTML validation ───────────────────────────
step
if [[ "${B4PUSH_SKIP_HTML_VALIDATE:-}" == "1" ]]; then
  skip "HTML validation (B4PUSH_SKIP_HTML_VALIDATE=1)"
else
  if (cd "$ROOT_DIR" && pnpm check:html); then
    pass "HTML validation passed"
  else
    fail "HTML validation"
  fi
fi

# ── Step 10: Playwright smoke e2e ─────────────────────
# Runs the styleguide + demo smoke fixtures against the pre-built dist/ and
# apps/demo/dist to verify both sites render and have no console errors.
# Excluded from CI b4push (CI runs E2E in the pr-checks smoke-e2e job instead)
# but included in local b4push for fast pre-push confidence.
step
if [[ "${B4PUSH_SKIP_E2E:-}" == "1" ]]; then
  skip "Playwright smoke (B4PUSH_SKIP_E2E=1)"
else
  if (cd "$ROOT_DIR" && heavy pnpm test:e2e); then
    pass "Playwright smoke passed"
  else
    fail "Playwright smoke e2e"
  fi
fi

# ── Step 11: Doc site (optional) ──────────────────────
# doc/ (#649) is a standalone zudo-doc workspace with its own build/deploy,
# decoupled from the root lifecycle. This step typechecks it, builds it, and
# link-checks it as a separate, independently-skippable block rather than
# gating the root build/link-check steps above on it.
step
if [[ "${B4PUSH_SKIP_DOC:-}" == "1" ]]; then
  skip "Doc site typecheck + build + link check (B4PUSH_SKIP_DOC=1)"
else
  if (cd "$ROOT_DIR" && pnpm --filter @zudo-sg/doc check && heavy pnpm build:doc && pnpm check:links:doc); then
    pass "Doc site typecheck + build + link check passed"
  else
    fail "Doc site typecheck + build + link check"
  fi
fi

# ── Step 12: Manual interactive smoke ─────────────────
# Auto-skipped when stdin is not a TTY (CI, agent-driven runs, `... | bash`)
# so b4push never blocks on a prompt nobody can answer.
step
if [[ "${B4PUSH_SKIP_MANUAL_SMOKE:-}" == "1" ]]; then
  skip "Manual smoke (B4PUSH_SKIP_MANUAL_SMOKE=1)"
elif [ ! -t 0 ]; then
  skip "Manual smoke (non-interactive, no TTY on stdin)"
else
  cat <<'MANUAL'
Run `pnpm preview` in another terminal and exercise:
  • home page renders
  • docs navigation works
  • search dropdown (if enabled)
  • dark/light theme toggle (if enabled)

Press [Enter] when all flows look healthy, or Ctrl-C to abort.
MANUAL
  if read -r _; then
    pass "Manual smoke acknowledged"
  else
    fail "Manual smoke (aborted)"
  fi
fi

# ── Summary ───────────────────────────────────────────
END_TIME=$(date +%s)
DURATION=$((END_TIME - START_TIME))

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  SUMMARY (${DURATION}s)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

if [ ${#FAILURES[@]} -eq 0 ]; then
  echo "✅ All $TOTAL_STEPS checks passed (or skipped). Safe to push."
  exit 0
else
  echo "❌ ${#FAILURES[@]} check(s) failed:"
  for f in "${FAILURES[@]}"; do
    echo "   - $f"
  done
  exit 1
fi
