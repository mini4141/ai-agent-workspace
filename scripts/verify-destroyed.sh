#!/usr/bin/env bash
# Exits non-zero if anything billable from this project is still alive. Direct describe calls decide;
# the tagging API is listed too but its index can lag by minutes.
set -uo pipefail
cd "$(dirname "$0")/.."
source scripts/lib-aws.sh

FAIL=0
check() {  # check <label> <command output that must be empty>
  local label="$1" out="$2"
  if [ -z "$out" ] || [ "$out" = None ] || [ "$out" = "[]" ]; then echo "ok    $label"; else echo "FAIL  $label: $out"; FAIL=1; fi
}

echo "== tagging API (Project=ai-agent-workspace), ap-southeast-2 and us-east-1 (CloudFront)"
for r in ap-southeast-2 us-east-1; do
  aws resourcegroupstaggingapi get-resources --region "$r" --tag-filters Key=Project,Values=ai-agent-workspace \
    --query 'ResourceTagMappingList[].ResourceARN' --output text | tr '\t' '\n' | sed -E 's/[0-9]{12}/<account-id>/g'
done
echo "== direct checks"
check "ECS clusters"           "$(aws ecs list-clusters --query "clusterArns[?contains(@, '/aaw')]" --output text)"
check "load balancers"         "$(aws elbv2 describe-load-balancers --query "LoadBalancers[?starts_with(LoadBalancerName, 'aaw')].LoadBalancerName" --output text 2>/dev/null)"
check "target groups"          "$(aws elbv2 describe-target-groups --query "TargetGroups[?starts_with(TargetGroupName, 'aaw')].TargetGroupName" --output text 2>/dev/null)"
check "RDS instances"          "$(aws rds describe-db-instances --query "DBInstances[?starts_with(DBInstanceIdentifier, 'aaw')].DBInstanceIdentifier" --output text)"
check "DynamoDB tables"        "$(aws dynamodb list-tables --query "TableNames[?starts_with(@, 'aaw')]" --output text)"
check "Lambda functions"       "$(aws lambda list-functions --query "Functions[?starts_with(FunctionName, 'aaw')].FunctionName" --output text)"
check "API Gateway APIs"       "$(aws apigatewayv2 get-apis --query "Items[?starts_with(Name, 'aaw')].Name" --output text)"
check "CloudFront distributions" "$(aws cloudfront list-distributions --query "DistributionList.Items[?contains(Origins.Items[].Id, 'agent')].Id" --output text)"
check "S3 buckets"             "$(aws s3api list-buckets --query "Buckets[?starts_with(Name, 'aaw-web')].Name" --output text)"
check "ECR repositories"       "$(aws ecr describe-repositories --query "repositories[?starts_with(repositoryName, 'aaw')].repositoryName" --output text 2>/dev/null)"
check "NAT gateways"           "$(aws ec2 describe-nat-gateways --filter Name=tag:Project,Values=ai-agent-workspace Name=state,Values=pending,available --query 'NatGateways[].NatGatewayId' --output text)"
check "VPCs"                   "$(aws ec2 describe-vpcs --filters Name=tag:Project,Values=ai-agent-workspace --query 'Vpcs[].VpcId' --output text)"
check "log groups"             "$(aws logs describe-log-groups --query "logGroups[?starts_with(logGroupName, '/ecs/aaw') || starts_with(logGroupName, '/aws/lambda/aaw')].logGroupName" --output text)"
check "IAM roles"              "$(aws iam list-roles --query "Roles[?starts_with(RoleName, 'aaw-')].RoleName" --output text)"

[ "$FAIL" = 0 ] && echo "verify-destroyed: nothing billable left" || echo "verify-destroyed: resources remain"
exit "$FAIL"
