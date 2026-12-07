#!/usr/bin/env bash
# Runs every local test layer against the running compose stack and saves reports under proof/phase1-local/tests/.
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=proof/phase1-local/tests
mkdir -p "$OUT"

docker compose ps --status running --services | grep -q '^web$' || scripts/dev-up.sh

export DATABASE_URL="${DATABASE_URL:-postgres://aaw:aaw-local-dev@localhost:56433/aaw}"
echo "== lint";        pnpm -r lint
echo "== unit";        pnpm exec vitest run agent/test --reporter=default --reporter=junit --outputFile.junit="$OUT/unit-junit.xml" | tee "$OUT/vitest.txt"
echo "== integration"; pnpm exec vitest run api/test --reporter=default --reporter=junit --outputFile.junit="$OUT/integration-junit.xml" | tee "$OUT/integration.txt"
echo "== e2e";         PW_JUNIT="$OUT/e2e-junit.xml" pnpm exec playwright test --project=e2e | tee "$OUT/playwright.txt"
echo "all green"
