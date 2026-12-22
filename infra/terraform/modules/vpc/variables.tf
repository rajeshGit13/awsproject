variable "name" {
  description = "Name prefix for the VPC resources."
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

variable "ssh_allowed_cidr" {
  description = "IPv4 CIDR allowed to SSH to instances, or null to disable inbound SSH."
  type        = string
  default     = null

  validation {
    condition     = var.ssh_allowed_cidr == null ? true : can(cidrnetmask(var.ssh_allowed_cidr))
    error_message = "Set a valid IPv4 CIDR or null to disable inbound SSH."
  }
}
