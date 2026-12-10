resource "google_service_account" "terraform" {
  project         = google_project.dev.project_id
  account_id      = "sa-terraform-dev"
  display_name    = "Terraform DEV Infrastructure"
  description     = var.observed_service_account.description
  disabled        = var.observed_service_account.disabled
  deletion_policy = "PREVENT"
  lifecycle {
    prevent_destroy = true
    postcondition {
      condition     = self.unique_id == "114406048914502188078"
      error_message = "Imported SA identity differs from the existing DEV identity. Stop; do not recreate it."
    }
  }
}
