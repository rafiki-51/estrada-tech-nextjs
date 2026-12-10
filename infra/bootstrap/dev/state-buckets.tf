resource "google_storage_bucket" "bootstrap" {
  project                     = google_project.dev.project_id
  name                        = "estrada-dev-tfstate-bootstrap-97813242603"
  location                    = upper(var.region)
  storage_class               = "STANDARD"
  uniform_bucket_level_access = true
  public_access_prevention    = "enforced"
  labels                      = var.observed_bucket_labels.bootstrap
  force_destroy               = false

  versioning { enabled = true }
  soft_delete_policy { retention_duration_seconds = 604800 }
  lifecycle { prevent_destroy = true }

  # No lifecycle_rule, retention_policy, holds or forced cleanup.
}

resource "google_storage_bucket" "operations" {
  project                     = google_project.dev.project_id
  name                        = "estrada-dev-tfstate-operations-97813242603"
  location                    = upper(var.region)
  storage_class               = "STANDARD"
  uniform_bucket_level_access = true
  public_access_prevention    = "enforced"
  labels                      = var.observed_bucket_labels.operations
  force_destroy               = false

  versioning { enabled = true }
  soft_delete_policy { retention_duration_seconds = 604800 }
  lifecycle { prevent_destroy = true }
}
