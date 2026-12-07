# Proof index

Each line is one artifact and what it proves. Screenshots are produced by `scripts/capture-proof.sh`.

## Phase 1: local (Docker Compose)

| Artifact | Proves |
|---|---|
| `phase1-local/screenshots/01-workspace.png` | React app with seeded notes served from Postgres through GraphQL (TanStack Query, Zustand) |
| `phase1-local/screenshots/02-agent-task.png` | Agent chat: `search_notes` and `create_task` tool calls inline, task created by the agent |
| `phase1-local/screenshots/03-call.png` | Svelte call widget, two tabs, WebRTC peer connection `connected` with video |
| `phase1-local/screenshots/04-grafana.png` | Grafana dashboard fed by Prometheus: request counts, tasks created, tool calls |
| `phase1-local/logs/headline.txt` | SSE stream of the headline prompt: tool_call, tool_result, text |
| `phase1-local/logs/mcp-calls.txt` | MCP server log with both tools called |
| `phase1-local/logs/graphql.txt` | GraphQL `tasks` response |
| `phase1-local/logs/db.txt` | Rows in Postgres (`tasks`, `notes`) |
| `phase1-local/logs/metrics.txt` | Prometheus counters from API and agent |
| `phase1-local/logs/compose-ps.txt` | The 8 running services |
| `phase1-local/tests/vitest.txt`, `unit-junit.xml` | Unit tests: mock tool selection, agent graph, session store |
| `phase1-local/tests/integration.txt`, `integration-junit.xml` | GraphQL against real Postgres |
| `phase1-local/tests/playwright.txt`, `e2e-junit.xml` | Browser tests: agent reminder becomes a task, two-tab WebRTC call |

## Phase 2: cloud (AWS, ap-southeast-2)

| Artifact | Proves |
|---|---|
| `phase2-cloud/screenshots/01-cloud-agent-task.png` | The headline flow on AWS through CloudFront: search and reminder tool calls, task row on RDS |
| `phase2-cloud/screenshots/02-cloud-call.png` | WebRTC signalling over WebSocket through CloudFront and the ALB, two tabs connected |
| `phase2-cloud/logs/headline.txt` | SSE response from API Gateway and Lambda |
| `phase2-cloud/logs/mcp-calls.txt` | MCP tool call log from CloudWatch (Lambda) |
| `phase2-cloud/logs/graphql.txt` | Tasks read through CloudFront and the ALB from RDS |
| `phase2-cloud/logs/dynamodb.txt` | Agent session item in DynamoDB |
| `phase2-cloud/resources.txt` | Deployed resources: Terraform state list and describe calls |
| `phase2-cloud/tests/smoke.txt`, `smoke-junit.xml` | The Playwright agent test run against the CloudFront URL |

## Phase 3: destroy

| Artifact | Proves |
|---|---|
| `phase3-destroy/destroy-summary.txt` | `terraform destroy`: 39 resources removed |
| `phase3-destroy/verify-destroyed.txt` | Direct checks for ECS, ALB, RDS, DynamoDB, Lambda, API Gateway, CloudFront, S3, ECR, NAT, VPC, logs and IAM: nothing left |
