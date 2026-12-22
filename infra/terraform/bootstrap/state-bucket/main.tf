module "state_bucket" {
  source = "../../modules/s3-bucket"

  bucket_name = "terraformstaterajesh-591312852252-ap-south-1-an"
  environment = "shared"

  tags = {
    Purpose = "terraform-state"
  }
}
