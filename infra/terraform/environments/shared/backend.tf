terraform {
  backend "s3" {
    bucket       = "terraformstaterajesh-591312852252-ap-south-1-an"
    key          = "shared/terraform.tfstate"
    region       = "ap-south-1"
    encrypt      = true
    use_lockfile = true
  }
}
