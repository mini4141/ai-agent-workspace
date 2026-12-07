# Shared by deploy, destroy and verify. Always the project profile, never the default one.
export AWS_PROFILE=ai-agent-workspace-deployer
export AWS_REGION=ap-southeast-2
export AWS_DEFAULT_REGION=ap-southeast-2
export AWS_PAGER=""
export MSYS_NO_PATHCONV=1
TF="terraform -chdir=infra"
