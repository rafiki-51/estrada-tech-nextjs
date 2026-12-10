# Administrative state migrated from the verified local snapshot via
# init -migrate-state. Uses human ADC; never impersonate the operational SA.
terraform {
  backend "gcs" {
    bucket = "estrada-dev-tfstate-bootstrap-97813242603"
    prefix = "bootstrap/dev"
  }
}
