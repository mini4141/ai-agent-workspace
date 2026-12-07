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
