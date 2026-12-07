# Decisions

One line each: date, decision, reason.

- 2026-12-07: pnpm workspace with esbuild bundles per service (no tsc build). Docker images only copy one `dist/*.js`, so builds are fast and small; `tsc --noEmit` is the lint step.
- 2026-12-07: Fastify 5 + GraphQL Yoga + Drizzle ORM on `pg`. Closest fit for the stack table; schema is created by a small SQL migration at API start.
- 2026-12-07: LangGraph-style loop is a ~40 line hand-written state graph (plan, tool, respond nodes with conditional edges). The real LangGraph pulls in LangChain core and adds nothing to the proof.
- 2026-12-07: MCP uses the official TypeScript SDK. Locally the MCP server is its own container over streamable HTTP; on AWS the Lambda runs the same server in-process over an in-memory transport and calls the API through CloudFront/ALB.
- 2026-12-07: Mock LLM selects tools by keyword. A fetch-based Anthropic client exists behind the same interface and is only used when `ANTHROPIC_API_KEY` is set.
- 2026-12-07: One nginx front (web image) serves the Vite build and proxies `/graphql`, `/agent`, `/signal`, so the browser uses relative URLs locally and on CloudFront.
- 2026-12-07: Cloud: CloudFront serves S3 (web), routes `/graphql*`, `/signal*`, `/healthz` to the ALB (ECS Fargate API) and `/agent/*` to API Gateway HTTP API (Lambda). Avoids mixed content and CORS. Lambda response is buffered SSE (HTTP API cannot stream).
- 2026-12-07: Playwright drives the installed Google Chrome (`channel: chrome`) so no browser download is added to the disk.
- 2026-12-07: Host ports are unusual numbers (56433, 4010-4012, 8087, 9097, 3007) to avoid the other projects' containers already running on this PC.
- 2026-12-07: CloudFront managed policy ids are looked up by name with data sources (a hardcoded id was wrong and CreateDistribution returned NoSuchCachePolicy).
- 2026-12-07: The Terraform AWS provider is pinned to `~> 5.80`; RDS uses the major version `16`. The DB password is a `random_password` passed to the task as an environment variable: acceptable for a stack that lives minutes, state stays local and gitignored.
- 2026-12-07: The tagging API is denied by an organization policy in us-east-1 for this profile, so `verify-destroyed.sh` relies on direct describe and list calls and prints the tag index only as information.
