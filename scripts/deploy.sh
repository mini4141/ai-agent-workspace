#!/usr/bin/env bash
# Deploys the whole stack to AWS from this PC and runs the agent reminder flow against it.
set -euo pipefail
cd "$(dirname "$0")/.."
source scripts/lib-aws.sh

aws sts get-caller-identity --query Arn --output text
echo "cloud window start: $(date -u +%H:%MZ)"

PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 pnpm install --frozen-lockfile
pnpm -r build

$TF init -input=false
$TF apply -auto-approve -input=false -target=aws_ecr_repository.api   # the image must exist before the ECS service starts

ECR="$($TF output -raw ecr_url)"
aws ecr get-login-password | docker login --username AWS --password-stdin "${ECR%%/*}"
docker build -t "$ECR:latest" api
docker push "$ECR:latest"

$TF apply -auto-approve -input=false
URL="$($TF output -raw web_url)"
aws s3 sync web/dist "s3://$($TF output -raw web_bucket)" --delete --only-show-errors

echo "waiting for $URL/healthz (ECS task, RDS migration, CloudFront)"
for i in $(seq 1 60); do
  code="$(curl -s -o /dev/null -w '%{http_code}' "$URL/healthz" || true)"
  [ "$code" = 200 ] && break
  sleep 15
done
[ "$code" = 200 ] || { echo "API did not become healthy"; exit 1; }

echo "smoke: agent reminder flow on AWS"
RESP="$(curl -s -N -X POST "$URL/agent/chat" -H 'content-type: application/json' \
  -d '{"prompt":"remind me to review the report tomorrow","sessionId":"smoke"}')"
echo "$RESP"
echo "$RESP" | grep -q 'create_task' || { echo "smoke failed"; exit 1; }
curl -s -X POST "$URL/graphql" -H 'content-type: application/json' -d '{"query":"{ tasks { title source } }"}' | grep -q '"agent"'
echo "smoke ok: $URL"
