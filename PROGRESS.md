# PROGRESS

Started: 2026-12-07. Cloud window started: 09:53Z (deploy.sh). Destroyed and verified: 10:11Z (about 18 minutes, estimated cost under $0.25).

## Baseline (before Phase 0)

- Free space on C: 52,820 MB
- Docker: 3 containers, 10 volumes, 3 images, 3 networks in use by other projects (bridge, host, none, kind, casebook_default, roblox-trend-analytics_default); no kind clusters, build cache 0 B
- Caches at baseline: npm-cache 1809 MB, pnpm-cache 1133 MB (pnpm store and ms-playwright not measured; free space is the final check)
- Compose project name for this repo: `aaw` (every container, volume, network and image is labelled or named for it)

## Phase 0: scaffold
- [x] Layout, README, PROGRESS, DECISIONS, AI_USAGE, .gitignore, .gitattributes, .env.example, CI workflow

## Phase 1: local
- [x] F1 notes and tasks (GraphQL)
- [x] F2 agent chat (SSE, inline tool calls)
- [x] F3 MCP tools `search_notes`, `create_task`
- [x] F4 call widget (Svelte, WebRTC, signalling)
- [x] F5 metrics (Prometheus, Grafana)
- [x] `tests/`: test reports for unit, integration, e2e
- [x] `logs/`: headline check, graphql.txt, db.txt, mcp-calls.txt
- [x] screenshots 01-workspace, 02-agent-task, 03-call, 04-grafana
- [x] `scripts/test-all.sh` green, proof index complete
- [x] CI green on main

## Coverage matrix (SPECS section 2)
- [x] TypeScript full stack with React and Node
- [x] GraphQL API
- [x] PostgreSQL
- [x] LLM agents and MCP tools
- [x] WebRTC
- [x] State management and data fetching (TanStack Query, Zustand)
- [x] AWS serverless and containers (Lambda, ECS, DynamoDB)
- [x] Terraform
- [x] Component library or widget (Svelte)
- [x] Monitoring (Prometheus, Grafana)

## Phase 2: cloud (AWS)
- [x] `screenshots/01-cloud-....png` headline behaviour on the cloud
- [x] `logs/` smoke output, `resources.txt`

## Phase 3: destroy
- [x] `destroy.sh` run, `verify-destroyed.sh` exit 0, output saved

## Phase 4: write-up
- [x] `docs/PORTFOLIO.md`, README, proof index
- [x] Disk cleanup check passed (free 53,455 MB vs baseline 52,820 MB)
