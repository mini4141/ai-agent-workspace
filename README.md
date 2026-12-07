# AI Agent Workspace

[![ci](https://github.com/mini4141/ai-agent-workspace/actions/workflows/ci.yml/badge.svg)](https://github.com/mini4141/ai-agent-workspace/actions/workflows/ci.yml)

A TypeScript full-stack workspace where an LLM agent does real work. A React app talks to a Node GraphQL API on Postgres. An agent service runs a small LangGraph-style loop, calls MCP tools (`search_notes`, `create_task`) and streams the result back over SSE. A Svelte call widget connects two browser tabs with WebRTC.

The one behaviour to look at: type **"remind me to review the report tomorrow"**. The agent calls `create_task` through MCP, a row lands in Postgres, and the task shows up in the UI and in the MCP tool log.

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

## Stack

TypeScript, Node 20, Fastify, GraphQL Yoga, Drizzle on Postgres 16, DynamoDB, MCP SDK, React 18 + Vite + TanStack Query + Zustand, Svelte 5 (custom element), WebRTC, Vitest, Playwright, Docker, Terraform, GitHub Actions, Prometheus and Grafana. On AWS: ECS Fargate, ALB, RDS, Lambda, API Gateway, DynamoDB, S3, CloudFront, ECR.

## Quickstart

Needs Node 20+, pnpm, Docker Desktop and Google Chrome (Playwright drives the installed Chrome).

```bash
scripts/dev-up.sh        # build bundles, start Postgres, DynamoDB Local, API, MCP, agent, web, Prometheus, Grafana
scripts/test-all.sh      # lint, unit, GraphQL + Postgres integration, Playwright e2e
scripts/dev-down.sh      # remove containers, volumes and images
```

Web: http://localhost:8087, Grafana: http://localhost:3007, Prometheus: http://localhost:9097. The default LLM is a deterministic mock that picks tools by keyword; set `ANTHROPIC_API_KEY` to use a real model.

## Deploy and destroy (AWS, ap-southeast-2)

```bash
scripts/deploy.sh        # terraform apply, push the API image, upload the web build, smoke test
scripts/capture-proof.sh cloud
scripts/destroy.sh       # empty buckets and ECR, scale ECS to 0, terraform destroy
scripts/verify-destroyed.sh
```

Uses the AWS profile `ai-agent-workspace-deployer`. Everything is tagged `Project=ai-agent-workspace` and lives for under two hours.

## More

- Proof of every feature: [proof/README.md](proof/README.md)
- Write-up: [docs/PORTFOLIO.md](docs/PORTFOLIO.md)
- Decisions: [docs/DECISIONS.md](docs/DECISIONS.md), AI usage: [docs/AI_USAGE.md](docs/AI_USAGE.md)
