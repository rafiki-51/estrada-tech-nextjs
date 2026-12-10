provider "google" {
  project                         = var.project_id
  region                          = var.region
  billing_project                 = var.project_id
  user_project_override           = true
  impersonate_service_account     = "sa-terraform-dev@estrada-engineering-dev.iam.gserviceaccount.com"
  add_terraform_attribution_label = false
}
