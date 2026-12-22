output "instances" {
  description = "EC2 instance details keyed by application name."
  value = {
    for index, application_name in var.application_names :
    application_name => {
      instance_id = module.ec2_instance[index].instance_id
      public_ip   = module.ec2_instance[index].public_ip
      public_dns  = module.ec2_instance[index].public_dns
    }
  }
}
