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

resource "google_service_account" "image_publisher" {
  project         = google_project.dev.project_id
  account_id      = "sa-image-publisher-dev"
  display_name    = "DEV image publisher"
  description     = "Publishes images only to the approved DEV Artifact Registry repository"
  disabled        = false
  deletion_policy = "PREVENT"
  lifecycle { prevent_destroy = true }
}

resource "google_service_account" "cloudrun_runtime" {
  project         = google_project.dev.project_id
  account_id      = "sa-cloudrun-runtime-dev"
  display_name    = "DEV Cloud Run application runtime"
  description     = "Application runtime identity without additional Google Cloud roles"
  disabled        = false
  deletion_policy = "PREVENT"
  lifecycle { prevent_destroy = true }
}
