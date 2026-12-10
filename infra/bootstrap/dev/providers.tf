# Uses human ADC, not the active gcloud configuration. No SA impersonation.
# Before any future command, review credential/impersonation environment
# overrides without printing credentials. Never inherit a laboratory quota.
provider "google" {
  project                         = var.project_id
  region                          = var.region
  billing_project                 = var.project_id
  user_project_override           = true
  add_terraform_attribution_label = false
}
