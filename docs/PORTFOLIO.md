# AI Agent Workspace: an LLM agent that does real work with MCP, GraphQL and Postgres

## The problem

Teams want an assistant that does more than chat: look up their notes, create a reminder, and hop on a call. This project is a small full-stack workspace built to show that end to end. A prompt like **"remind me to review the report tomorrow"** goes through an agent loop, calls an MCP tool, writes a row in Postgres through the GraphQL API, and appears in the UI, the tool log and the dashboards.

Breadth was the goal: every layer of a modern TypeScript product stack runs in real code, locally in Docker Compose and on AWS with Terraform.

## Architecture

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

On AWS the same code runs as:

```mermaid
flowchart LR
  B[Browser] --> CF[CloudFront]
  CF -->|static| S3[(S3)]
  CF -->|/graphql /signal| ALB[ALB]
  ALB --> ECS[ECS Fargate API]
  ECS --> RDS[(RDS Postgres)]
  CF -->|/agent/chat| APIGW[API Gateway]
  APIGW --> LM[Lambda agent + MCP]
  LM --> DDB[(DynamoDB)]
  LM -->|MCP tools call GraphQL| ALB
```

## Stack and the requirements it covers

| Requirement | Technology | Where |
|---|---|---|
| TypeScript full stack with React and Node | TypeScript, React 18, Vite, Node 20, Fastify | `web/`, `api/` |
| GraphQL API | GraphQL Yoga | `api/src/schema.ts` |
| PostgreSQL | Postgres 16, Drizzle ORM | `api/src/db.ts` |
| LLM agents and MCP tools | MCP TypeScript SDK client and server, hand-written LangGraph-style state graph, provider interface with a mock | `agent/`, `mcp/` |
| WebRTC | RTCPeerConnection, signalling WebSocket | `web/src/widget`, `api/src/signal.ts` |
| State management and data fetching | Zustand, TanStack Query | `web/src` |
| AWS serverless and containers | Lambda, API Gateway, ECS Fargate, ALB, DynamoDB, RDS, S3, CloudFront, ECR | `infra/` |
| Terraform | Terraform, one flat module | `infra/` |
| Component library or widget | Svelte 5 custom element mounted in React | `web/src/widget/CallWidget.svelte` (83 lines) |
| Monitoring | Prometheus, Grafana provisioned dashboard | `ops/` |
| Tests and CI | Vitest, Playwright, GitHub Actions | `agent/test`, `api/test`, `tests/`, `.github/workflows` |

## What it looks like

**Agent turns a prompt into a saved task** (tool calls shown inline, task row tagged `agent`):

![Agent task](../proof/phase1-local/screenshots/02-agent-task.png)

**Two tabs connected over WebRTC** through the Svelte widget (fake camera feed):

![Call](../proof/phase1-local/screenshots/03-call.png)

**Grafana** fed by Prometheus: requests per route, tasks created, MCP tool calls:

![Grafana](../proof/phase1-local/screenshots/04-grafana.png)

**The same flow on AWS**, served from CloudFront:

![Cloud agent task](../proof/phase2-cloud/screenshots/01-cloud-agent-task.png)

More: [proof index](../proof/README.md), MCP tool log in `proof/phase1-local/logs/mcp-calls.txt` and the Lambda version in `proof/phase2-cloud/logs/mcp-calls.txt`, destroy check in `proof/phase3-destroy/verify-destroyed.txt`.

## What was hard

- **One URL for everything.** Browsers block an HTTPS page calling an HTTP load balancer. CloudFront fronts S3, the ALB and API Gateway with path behaviours, so the app uses relative URLs locally (nginx) and on AWS (CloudFront), with no CORS.
- **MCP inside Lambda.** The agent needs an MCP server, but a Lambda cannot run a sidecar. The same server code runs in-process over an in-memory transport on AWS and over streamable HTTP in its own container locally. The tools still call the GraphQL API over the network.
- **Streaming on serverless.** API Gateway HTTP APIs buffer responses, so the Lambda returns the same SSE wire format in one piece; locally the stream is live.
- **WebRTC without a media server.** The signalling server only relays messages between two peers in a room and tells the second one to make the offer. A data channel guarantees negotiation even without a camera.
- **Deterministic AI in tests.** The LLM sits behind an interface. A keyword-based mock chooses tools so tests and CI never need a key or a paid call. A real model plugs in with an environment variable.

## Cloud cost

About 20 minutes of AWS time in `ap-southeast-2`: one Fargate task (0.25 vCPU), one ALB, one `db.t4g.micro` RDS instance, Lambda, API Gateway, DynamoDB on demand, CloudFront and S3. Estimated cost under $0.25. No NAT gateway. Everything was destroyed afterwards and `verify-destroyed.sh` confirmed nothing is left.

## How to reproduce

```bash
scripts/dev-up.sh          # local stack
scripts/test-all.sh        # lint, unit, integration (Postgres), Playwright e2e
scripts/capture-proof.sh local

scripts/deploy.sh          # AWS (profile ai-agent-workspace-deployer)
scripts/capture-proof.sh cloud
scripts/destroy.sh && scripts/verify-destroyed.sh
```
