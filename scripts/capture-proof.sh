#!/usr/bin/env bash
# Usage: scripts/capture-proof.sh local|cloud
# Captures logs and screenshots (Playwright, headless Chrome) into proof/phase1-local or proof/phase2-cloud.
set -euo pipefail
cd "$(dirname "$0")/.."
PHASE="${1:?usage: capture-proof.sh local|cloud}"

redact() { sed -E 's/[0-9]{12}/<account-id>/g; s/AKIA[0-9A-Z]{16}/<key>/g; s/([0-9]{1,3}\.){3}[0-9]{1,3}/<ip>/g'; }
PROMPT='{"prompt":"remind me to review the report tomorrow","sessionId":"proof"}'
GQL='{"query":"{ tasks { id title due source createdAt } }"}'

if [ "$PHASE" = local ]; then
  OUT=proof/phase1-local
  BASE=http://localhost:8087
  mkdir -p "$OUT/logs" "$OUT/screenshots" "$OUT/tests"
  PHASE=local PW_JUNIT="$OUT/tests/capture-junit.xml" pnpm exec playwright test --project=capture
  docker compose ps > "$OUT/logs/compose-ps.txt"

  curl -s -N -X POST "$BASE/agent/chat" -H 'content-type: application/json' -d "$PROMPT" > "$OUT/logs/headline.txt"
  { echo "# GraphQL tasks query through the web proxy"; curl -s -X POST "$BASE/graphql" -H 'content-type: application/json' -d "$GQL"; echo; } > "$OUT/logs/graphql.txt"
  { echo "# Postgres rows (docker compose exec postgres psql)"
    docker compose exec -T postgres psql -U aaw -d aaw -c "select id, title, due, source from tasks order by id desc limit 5;" -c "select id, title from notes order by id;"
  } > "$OUT/logs/db.txt"
  { echo "# MCP server tool-call log (docker compose logs mcp)"; docker compose logs --no-log-prefix mcp | grep mcp_tool_call; } > "$OUT/logs/mcp-calls.txt"
  { echo "# Prometheus counters from the API and agent"
    curl -s http://localhost:4010/metrics | grep -E '^(http_requests_total|tasks_created_total)'
    curl -s http://localhost:4011/metrics | grep -E '^agent_'; } > "$OUT/logs/metrics.txt"
else
  OUT=proof/phase2-cloud
  URL="$(terraform -chdir=infra output -raw web_url)"
  mkdir -p "$OUT/logs" "$OUT/screenshots" "$OUT/tests"
  { echo "# Agent reminder flow through CloudFront, API Gateway and Lambda (SSE)"
    curl -s -N -X POST "$URL/agent/chat" -H 'content-type: application/json' -d "$PROMPT"; } | redact > "$OUT/logs/headline.txt"
  { echo "# GraphQL tasks on RDS through CloudFront and the ALB"
    curl -s -X POST "$URL/graphql" -H 'content-type: application/json' -d "$GQL"; echo; } | redact > "$OUT/logs/graphql.txt"
  { echo "# Lambda log lines for MCP tool calls (CloudWatch)"
    MSYS_NO_PATHCONV=1 aws logs filter-log-events --profile ai-agent-workspace-deployer --region ap-southeast-2 \
      --log-group-name "$(terraform -chdir=infra output -raw lambda_log_group)" --filter-pattern mcp_tool_call \
      --query 'events[].message' --output text; } | redact > "$OUT/logs/mcp-calls.txt"
  { echo "# DynamoDB agent session item"
    aws dynamodb get-item --profile ai-agent-workspace-deployer --region ap-southeast-2 \
      --table-name "$(terraform -chdir=infra output -raw sessions_table)" --key '{"session_id":{"S":"proof"}}' \
      --query 'Item.{session_id:session_id.S,updated_at:updated_at.S}' --output json; } | redact > "$OUT/logs/dynamodb.txt"
  BASE_URL="$URL" PHASE=cloud PW_JUNIT="$OUT/tests/capture-junit.xml" pnpm exec playwright test --project=capture
  BASE_URL="$URL" PW_JUNIT="$OUT/tests/smoke-junit.xml" pnpm exec playwright test --project=e2e agent.spec.ts | redact | tee "$OUT/tests/smoke.txt"
fi
