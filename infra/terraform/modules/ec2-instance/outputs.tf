output "instance_id" {
  description = "ID of the EC2 instance."
  value       = aws_instance.vm.id
}

output "public_ip" {
  description = "Public IPv4 address of the EC2 instance."
  value       = aws_instance.vm.public_ip
}

output "public_dns" {
  description = "Public DNS name of the EC2 instance."
  value       = aws_instance.vm.public_dns
}
