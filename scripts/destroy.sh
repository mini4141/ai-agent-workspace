#!/usr/bin/env bash
# Idempotent: unblocks what would stall terraform destroy, then destroys. Safe to re-run.
set -uo pipefail
cd "$(dirname "$0")/.."
source scripts/lib-aws.sh

if $TF state list 2>/dev/null | grep -q .; then
  aws ecs update-service --cluster aaw --service api --desired-count 0 >/dev/null 2>&1 || true
  BUCKET="$($TF output -raw web_bucket 2>/dev/null || true)"
  [ -n "$BUCKET" ] && aws s3 rm "s3://$BUCKET" --recursive --only-show-errors || true
  REPO="$(aws ecr describe-repositories --repository-names aaw-api --query 'repositories[0].repositoryName' --output text 2>/dev/null || true)"
  if [ -n "$REPO" ] && [ "$REPO" != None ]; then
    IDS="$(aws ecr list-images --repository-name aaw-api --query 'imageIds[*]' --output json)"
    [ "$IDS" != "[]" ] && aws ecr batch-delete-image --repository-name aaw-api --image-ids "$IDS" >/dev/null || true
  fi
  $TF destroy -auto-approve -input=false || $TF destroy -auto-approve -input=false
else
  echo "terraform state is empty: nothing to destroy"
fi
echo "cloud window end: $(date -u +%H:%MZ)"
