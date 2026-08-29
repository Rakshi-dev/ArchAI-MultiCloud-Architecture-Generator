output "alb_dns_name" {
  description = "Public URL to access the FastAPI backend load balancer"
  value       = aws_lb.alb.dns_name
}

output "cloudfront_domain_name" {
  description = "Public URL to access the React frontend application via CloudFront CDN"
  value       = aws_cloudfront_distribution.cdn.domain_name
}

output "s3_bucket_name" {
  description = "Name of the S3 bucket where you should upload the React built assets (dist/)"
  value       = aws_s3_bucket.frontend_bucket.id
}

output "rds_endpoint" {
  description = "Endpoint address of the Relational Database PostgreSQL instance"
  value       = aws_db_instance.postgres.endpoint
}

output "ecr_repository_url" {
  description = "The URL of the ECR repository for the backend image"
  value       = aws_ecr_repository.backend.repository_url
}
