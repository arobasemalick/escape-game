#!/usr/bin/env bash
# "Stop" hook: runs lint and type checking when Claude finishes its answer.
#
# Exit codes:
#   0 = Claude may stop;
#   2 = Claude must continue, and receives what is written to stderr.
#
# To avoid a loop, code 2 is returned only once: after that, "stop_hook_active"
# is true and the user is simply warned.

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
input=$(cat)

warn_user() {
  printf '{"systemMessage": "%s"}\n' "$1"
  exit 0
}

# A tooling problem, not a code error: no point in sending Claude back to work.
if [[ ! -x node_modules/.bin/eslint || ! -x node_modules/.bin/tsc ]]; then
  warn_user "Lint and type checking skipped: dependencies are missing (npm install)."
fi

logs=$(mktemp -d)
trap 'rm -rf "$logs"' EXIT

node_modules/.bin/eslint --cache . >"$logs/lint" 2>&1 &
lint_pid=$!
node_modules/.bin/tsc --noEmit >"$logs/typecheck" 2>&1 &
typecheck_pid=$!

failures=()
wait "$lint_pid" || failures+=(lint)
wait "$typecheck_pid" || failures+=(typecheck)

[[ ${#failures[@]} -eq 0 ]] && exit 0

if grep -qE '"stop_hook_active"[[:space:]]*:[[:space:]]*true' <<<"$input"; then
  warn_user "Still failing after one fix: ${failures[*]}. Details: npm run lint, npm run typecheck."
fi

{
  echo "Fix these errors before finishing (${failures[*]}):"
  for failure in "${failures[@]}"; do
    echo "--- $failure"
    head -c 6000 "$logs/$failure"
  done
} >&2
exit 2
