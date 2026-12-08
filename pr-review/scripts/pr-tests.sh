#!/usr/bin/env bash
# Run a PR's tests in a throwaway export of its head commit, so the user's checkout is never touched.
#
# Usage: pr-tests.sh <repo-dir> <sha> <log-dir> [-- <test command...>]
#
# Without a command it detects the project: pnpm / yarn / bun / npm (lockfile decides), go, cargo.
# Anything else: pass the command after `--` (from the project's WORKFLOW.md, CI config or README).
# Env vars set when calling this script reach the tests; say so in the report if you set any.
#
# Writes <log-dir>/tests-install.log and <log-dir>/tests.log, prints a short result,
# and deletes the export (keep it with PR_TESTS_KEEP=1). Exit code = the test command's.
# Note: git archive leaves out submodules and git-ignored files such as .env.
set -uo pipefail

if [ $# -lt 3 ]; then
  echo "usage: $0 <repo-dir> <sha> <log-dir> [-- <test command...>]" >&2
  exit 2
fi
repo_dir=$1
sha=$2
log_dir=$3
shift 3
[ "${1:-}" = "--" ] && shift

mkdir -p "$log_dir"
log_dir=$(cd "$log_dir" && pwd)
export_dir=$(mktemp -d "${TMPDIR:-/tmp}/pr-tests.XXXXXX")
cleanup() { [ "${PR_TESTS_KEEP:-0}" = "1" ] && echo "export kept at $export_dir" || rm -rf "$export_dir"; }
trap cleanup EXIT

if ! git -C "$repo_dir" archive "$sha" | tar -x -C "$export_dir"; then
  echo "could not export $sha from $repo_dir" >&2
  exit 2
fi
cd "$export_dir"

install_cmd=""
if [ $# -gt 0 ]; then
  test_cmd="$*"
elif [ -f pnpm-lock.yaml ]; then install_cmd="pnpm install --frozen-lockfile"; test_cmd="pnpm test"
elif [ -f yarn.lock ]; then install_cmd="yarn install --frozen-lockfile --non-interactive"; test_cmd="yarn test"
elif [ -f bun.lock ] || [ -f bun.lockb ]; then install_cmd="bun install --frozen-lockfile"; test_cmd="bun run test"
elif [ -f package-lock.json ]; then install_cmd="npm ci --no-audit --no-fund"; test_cmd="npm test"
elif [ -f package.json ]; then install_cmd="npm install --no-audit --no-fund --no-package-lock"; test_cmd="npm test"
elif [ -f go.mod ]; then test_cmd="go test ./..."
elif [ -f Cargo.toml ]; then test_cmd="cargo test"
else
  echo "no known test setup at the repo root; pass the command after --" >&2
  exit 2
fi

echo "export: $sha → $export_dir"
if [ -n "$install_cmd" ]; then
  echo "install: $install_cmd"
  if ! bash -c "$install_cmd" > "$log_dir/tests-install.log" 2>&1; then
    echo "INSTALL FAILED, see $log_dir/tests-install.log:"
    tail -20 "$log_dir/tests-install.log"
    exit 3
  fi
fi

echo "test: $test_cmd"
bash -c "$test_cmd" > "$log_dir/tests.log" 2>&1
status=$?

echo "exit code: $status (log: $log_dir/tests.log)"
# Summary lines of the common runners, else the tail
summary=$(grep -E '^(Tests|Test Suites|Test Files|Suites):|^ *(Tests|Test Files) +[0-9]|[0-9]+ (passing|failing|pending)|^(ok|FAIL)[[:space:]]|^test result:' "$log_dir/tests.log" | tail -15)
if [ -n "$summary" ]; then echo "$summary"; else tail -15 "$log_dir/tests.log"; fi
exit $status
