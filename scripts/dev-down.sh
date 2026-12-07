#!/usr/bin/env bash
# Stop the stack and remove this project's containers, volumes, networks and images.
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose down -v --rmi local --remove-orphans
