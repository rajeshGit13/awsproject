output "instances" {
  description = "EC2 instance details keyed by application name."
  value = {
    for index, application_name in var.application_names :
    application_name => {
      instance_id = module.ec2_instance[index].instance_id
      public_ip   = module.ec2_instance[index].public_ip
      public_dns  = module.ec2_instance[index].public_dns
    }
  }
}

output "app_bucket_name" {
  description = "Name of the staging application storage bucket."
  value       = module.app_storage.bucket_name
}

output "app_bucket_arn" {
  description = "ARN of the staging application storage bucket."
  value       = module.app_storage.bucket_arn
}

output "inapptestaws_bucket_name" {
  description = "Name of the imported inapptestaws bucket."
  value       = aws_s3_bucket.inapptestaws.id
}

output "inapptestaws_bucket_arn" {
  description = "ARN of the imported inapptestaws bucket."
  value       = aws_s3_bucket.inapptestaws.arn
}
