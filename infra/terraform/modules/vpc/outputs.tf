output "vpc_id" {
  description = "ID of the created VPC."
  value       = aws_vpc.main.id
}

output "public_subnet_id" {
  description = "ID of the public subnet."
  value       = aws_subnet.public.id
}

output "default_security_group_id" {
  description = "ID of the VPC default security group."
  value       = aws_default_security_group.main.id
}
