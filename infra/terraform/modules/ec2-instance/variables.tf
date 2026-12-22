variable "name" {
  description = "Name used for the EC2 instance."
  type        = string
}

variable "environment" {
  description = "Environment name applied to resource tags."
  type        = string

  validation {
    condition     = contains(["dev", "staging", "production"], var.environment)
    error_message = "Environment must be dev, staging, or production."
  }
}

variable "subnet_id" {
  description = "ID of the subnet in which to create the EC2 instance."
  type        = string
}

variable "security_group_id" {
  description = "ID of the security group to attach to the EC2 instance."
  type        = string
}

variable "instance_type" {
  description = "EC2 instance type."
  type        = string
}

variable "key_pair_name" {
  description = "Name of an existing EC2 key pair in the selected region."
  type        = string
}

