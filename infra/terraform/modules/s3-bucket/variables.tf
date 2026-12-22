variable "bucket_name" {
  description = "Globally unique S3 bucket name."
  type        = string

  validation {
    condition     = can(regex("^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$", var.bucket_name))
    error_message = "Bucket names must be 3-63 characters and use lowercase letters, numbers, periods, or hyphens."
  }
}

variable "environment" {
  description = "Environment name applied to the bucket tags."
  type        = string
}

variable "versioning_enabled" {
  description = "Whether to enable S3 object versioning."
  type        = bool
  default     = true
}

variable "force_destroy" {
  description = "Whether to delete all objects when destroying the bucket. Keep false to protect stored data."
  type        = bool
  default     = false
}

variable "tags" {
  description = "Additional tags to apply to the S3 bucket."
  type        = map(string)
  default     = {}
}
