# Backend authentication is independent of provider authentication.
# Uses human ADC as source, then impersonates ONLY this operational SA.
terraform {
  backend "gcs" {
    bucket                      = "estrada-dev-tfstate-operations-97813242603"
    prefix                      = "foundation/dev"
    impersonate_service_account = "sa-terraform-dev@estrada-engineering-dev.iam.gserviceaccount.com"
  }
}
