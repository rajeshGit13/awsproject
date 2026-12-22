terraform {
  required_version = ">= 1.10.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = ">= 5.0, < 7.0"
    }
  }
}

provider "aws" {
  region = "ap-south-1"
}

resource "aws_s3_bucket" "inapptestaws" {
  bucket        = "inapptestaws"
  force_destroy = false

  lifecycle {
    prevent_destroy = true
  }
}
