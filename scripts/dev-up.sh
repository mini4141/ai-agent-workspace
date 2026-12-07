#!/usr/bin/env bash
# Build every bundle on the host, then start the whole stack with Docker Compose.
set -euo pipefail
cd "$(dirname "$0")/.."
PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 pnpm install --frozen-lockfile
pnpm -r build
docker compose up -d --build --wait --wait-timeout 180
echo "web:        http://localhost:8087"
echo "grafana:    http://localhost:3007"
echo "prometheus: http://localhost:9097"
