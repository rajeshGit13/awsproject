variable "aws_region" {
  description = "AWS region in which to create the VM."
  type        = string
  default     = "ap-south-1"
}

variable "name" {
  description = "Name prefix used for the shared network resources."
  type        = string
  default     = "daymark-staging"
}

variable "application_names" {
  description = "Names of the five applications deployed to EC2 instances."
  type        = list(string)
  default = [
    "daymark-app-1",
    "daymark-app-2",
    "daymark-app-3",
    "daymark-app-4",
    "daymark-app-5"
  ]

  validation {
    condition     = length(var.application_names) == 5
    error_message = "Exactly five application names must be provided."
  }

  validation {
    condition     = length(distinct(var.application_names)) == 5
    error_message = "Application names must be unique."
  }
}

variable "instance_type" {
  description = "EC2 instance type."
  type        = string
  default     = "t3.micro"
}

variable "key_pair_name" {
  description = "Name of an existing EC2 key pair in the selected region."
  type        = string
  default     = "Serverpem"
}

variable "ssh_allowed_cidr" {
  description = "IPv4 CIDR allowed to SSH to the VM, or null to disable inbound SSH."
  type        = string
  default     = null

  validation {
    condition     = var.ssh_allowed_cidr == null ? true : can(cidrnetmask(var.ssh_allowed_cidr))
    error_message = "Set a valid IPv4 CIDR or null to disable inbound SSH."
  }
}

variable "app_bucket_name" {
  description = "Globally unique S3 bucket name for staging application storage."
  type        = string
  default     = "rajeshstatefilesow"
}
