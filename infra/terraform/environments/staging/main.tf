module "vpc" {
  source = "../../modules/vpc"

  name             = var.name
  environment      = "staging"
  ssh_allowed_cidr = var.ssh_allowed_cidr
}

module "ec2_instance" {
  source = "../../modules/ec2-instance"

  count = length(var.application_names)

  depends_on = [module.vpc]

  name              = var.application_names[count.index]
  environment       = "staging"
  subnet_id         = module.vpc.public_subnet_id
  security_group_id = module.vpc.default_security_group_id
  instance_type     = var.instance_type
  key_pair_name     = var.key_pair_name
}

module "app_storage" {
  source = "../../modules/s3-bucket"

  bucket_name = var.app_bucket_name
  environment = "staging"

  tags = {
    Application = "daymark"
  }
}

# This bucket already exists, so it is imported rather than created.
import {
  to = aws_s3_bucket.inapptestaws
  id = "inapptestaws"
}

resource "aws_s3_bucket" "inapptestaws" {
  bucket        = "inapptestaws"
  force_destroy = false

  lifecycle {
    prevent_destroy = true
  }
}

moved {
  from = module.ec2_instance
  to   = module.ec2_instance[0]
}

moved {
  from = module.ec2_instance.aws_vpc.main
  to   = module.vpc.aws_vpc.main
}

moved {
  from = module.ec2_instance.aws_internet_gateway.main
  to   = module.vpc.aws_internet_gateway.main
}

moved {
  from = module.ec2_instance.aws_subnet.public
  to   = module.vpc.aws_subnet.public
}

moved {
  from = module.ec2_instance.aws_route_table.public
  to   = module.vpc.aws_route_table.public
}

moved {
  from = module.ec2_instance.aws_route_table_association.public
  to   = module.vpc.aws_route_table_association.public
}

moved {
  from = module.ec2_instance.aws_default_security_group.vm
  to   = module.vpc.aws_default_security_group.main
}
