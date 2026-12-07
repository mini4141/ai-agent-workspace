#!/usr/bin/env bash
# Loads the demo notes (idempotent). The API also does this on start-up.
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose exec -T api node index.mjs seed
