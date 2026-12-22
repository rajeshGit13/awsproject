output "bucket_name" {
  description = "Name of the shared application bucket."
  value       = aws_s3_bucket.inapptestaws.id
}

output "bucket_arn" {
  description = "ARN of the shared application bucket."
  value       = aws_s3_bucket.inapptestaws.arn
}
