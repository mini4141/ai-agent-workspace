# AI usage

Claude Code wrote the first version of this repository from `SPECS.md`: scaffold, services, tests, Terraform and scripts.

Review and verification:
- Every feature has a test that ran locally (Vitest unit, GraphQL with Postgres, Playwright agent flow and two-tab WebRTC call).
- Generated Terraform was applied for real on AWS, smoke-tested through CloudFront, then destroyed and verified (`proof/phase3-destroy/`).
- Dependencies and versions are pinned by lockfile; nothing generated was trusted without a running check.
- Secrets are never committed; proof output is redacted for account IDs and IPs.
