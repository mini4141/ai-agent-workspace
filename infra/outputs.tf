output "web_url" { value = "https://${aws_cloudfront_distribution.web.domain_name}" }
output "alb_dns" { value = aws_lb.main.dns_name }
output "ecr_url" { value = aws_ecr_repository.api.repository_url }
output "web_bucket" { value = aws_s3_bucket.web.bucket }
output "sessions_table" { value = aws_dynamodb_table.sessions.name }
output "lambda_log_group" { value = aws_cloudwatch_log_group.agent.name }
output "cluster" { value = aws_ecs_cluster.main.name }
