#!/usr/bin/env bash
# stop hook: blocks "done" (exit 2) while typecheck, lint or tests fail; skips when nothing changed
cd "$(dirname "$0")/.."
base=$(git merge-base HEAD origin/main 2>/dev/null || echo HEAD)
[ -z "$(git status --porcelain)" ] && [ "$(git rev-parse HEAD)" = "$(git rev-parse "$base")" ] && exit 0
out=$( { npx tsc --noEmit && npx eslint src --max-warnings 0 && npm test --silent; } 2>&1 ) || {
  printf 'checks failed, fix before finishing:\n%s\n' "$(tail -n 60 <<<"$out")" >&2
  exit 2
}
