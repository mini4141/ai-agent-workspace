# SPECS.md: AI Agent Workspace

## 1. Summary

Workspace users keep notes and tasks and ask an agent for help. The GraphQL API serves notes and tasks from Postgres. The agent service runs an LLM loop with MCP tools and stores session state in DynamoDB. The UI streams answers, and a call widget joins a WebRTC room.

**Demo story:**
1. Open the workspace with seeded notes.
2. Ask the agent to find notes about a topic; see the `search_notes` call.
3. Ask it to create a reminder; a task appears via `create_task`.
4. Join the call widget in two browser tabs and see media connect.
5. Repeat the agent demo on the AWS deployment.

## 2. Requirement coverage matrix

Each row is a requirement found in the mapped jobs, in generic words (no company names). `Covered by` points to code or config. `Proof` points to a file in `proof/`.

| Requirement | Covered by | Proof |
|---|---|---|
| TypeScript full stack with React and Node | `web/`, `api/` | `tests/vitest.txt` |
| GraphQL API | `api/schema` | `logs/graphql.txt` |
| PostgreSQL | `api/db` | `logs/db.txt` |
| LLM agents and MCP tools | `agent/`, `mcp/` | `logs/mcp-calls.txt` |
| WebRTC | `web/call` | `screenshots/03-call.png` |
| State management and data fetching (TanStack Query, Zustand) | `web/` | `screenshots/01-workspace.png` |
| AWS serverless and containers (Lambda, ECS, DynamoDB) | `infra/` | `phase2-cloud/resources.txt` |
| Terraform | `infra/` | `phase2-cloud/resources.txt` |
| Component library or widget (Svelte) | `web/widget` | `screenshots/03-call.png` |
| Monitoring (Prometheus, Grafana) | `ops/` | `screenshots/04-grafana.png` |

Mapped jobs (internal, kept out of the repo): 26, 28, 24, 21, 22. Headline items: TypeScript React and Node, GraphQL, Postgres, LLM agents and MCP, WebRTC, AWS with Terraform.

## 3. Architecture

```mermaid
flowchart LR
  U[React app] -->|GraphQL| A[Node API]
  A --> PG[(Postgres)]
  U -->|SSE| AG[Agent service]
  AG -->|MCP| M[MCP server]
  M --> A
  AG --> DD[(DynamoDB)]
  AG --> L[LLM provider or mock]
  U -->|WebSocket| S[Signalling]
  U --> W[Svelte call widget]
```

## 4. Repository layout

```
web/                   React app and widget
api/                   GraphQL API
agent/                 agent loop (Lambda handler)
mcp/                   MCP server
infra/                 Terraform
scripts/  docs/  tests/  proof/
```

## 5. Features (end-to-end)

### F1: Notes and tasks
- GraphQL queries and mutations for notes and tasks.
- **Accept:** Create and list round-trip.

### F2: Agent chat
- Streaming answers through SSE; tool calls shown inline.
- **Accept:** A prompt produces a visible tool call.

### F3: MCP tools
- `search_notes` and `create_task` exposed by an MCP server.
- **Accept:** The tool log shows both calls.

### F4: Call widget
- Svelte WebRTC panel with a signalling WebSocket.
- **Accept:** Two tabs connect.

### F5: Metrics
- Prometheus `/metrics`; a Grafana dashboard.
- **Accept:** Dashboard shows request counts.

## 6. Data model

- `notes(id, title, body, created_at)`
- `tasks(id, title, due, source, created_at)`
- DynamoDB `agent_sessions(session_id, messages, updated_at)`

## 7. Interfaces

- **GraphQL:** `notes`, `tasks`, `createTask`, `createNote`.
- **HTTP:** `POST /agent/chat` (SSE), `GET /healthz`, `/metrics`.
- **WebSocket:** `/signal`.

## 8. Test plan

| Layer | Test |
|---|---|
| unit | tool selection and resolvers |
| integration | GraphQL with Postgres |
| e2e | Playwright asks for a reminder and sees a task |
| smoke (cloud) | same agent call on AWS |

## 9. Phase 1: Local

Docker Compose runs Postgres, DynamoDB Local, the API, agent, MCP server and Vite app with the mock LLM.

- [ ] `tests/`: test reports for every layer in §8
- [ ] `logs/`: output of the headline check and each requirement log named in §2
- [ ] `screenshots/01-...png` onward: one per screenshot named in §2, named NN-what-it-shows

## 10. Phase 2: Cloud (AWS)

| Local | AWS |
|---|---|
| DynamoDB Local | DynamoDB |
| Postgres container | RDS Postgres |
| API container | ECS Fargate behind an ALB |
| agent process | Lambda with function URL |
| static web build | S3 and CloudFront |

`scripts/deploy.sh`:
1. `terraform apply` in `infra/`
2. push images, deploy ECS and Lambda, upload the web build
3. migrate and seed
4. run the agent reminder flow on AWS

- [ ] `screenshots/01-cloud-....png` for the headline behaviour on the cloud
- [ ] `logs/` smoke output, `resources.txt`

## 11. Phase 3: Destroy

Run `scripts/destroy.sh` (scale ECS services to 0, empty S3 buckets and ECR, then `terraform destroy`). `verify-destroyed.sh` checks for no ECS clusters and services, load balancers, RDS, DynamoDB tables, Lambda, CloudFront distributions, S3 and ECR.

## 12. Out of scope

Real authentication, multi-user permissions, production-grade media servers, prompt tuning.
