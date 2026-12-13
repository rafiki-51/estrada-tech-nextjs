# Keep service management explicit; do not manage default APIs in bulk.
resource "google_project_service" "resource_manager" {
  project            = google_project.dev.project_id
  service            = "cloudresourcemanager.googleapis.com"
  disable_on_destroy = false
  deletion_policy    = "PREVENT"
  lifecycle { prevent_destroy = true }
}

resource "google_project_service" "iam" {
  project            = google_project.dev.project_id
  service            = "iam.googleapis.com"
  disable_on_destroy = false
  deletion_policy    = "PREVENT"
  lifecycle { prevent_destroy = true }
}

resource "google_project_service" "iam_credentials" {
  project            = google_project.dev.project_id
  service            = "iamcredentials.googleapis.com"
  disable_on_destroy = false
  deletion_policy    = "PREVENT"
  lifecycle { prevent_destroy = true }
}

resource "google_project_service" "billing_budgets" {
  project            = google_project.dev.project_id
  service            = "billingbudgets.googleapis.com"
  disable_on_destroy = false
  deletion_policy    = "PREVENT"
  lifecycle { prevent_destroy = true }
}

resource "google_project_service" "cloud_billing" {
  project            = google_project.dev.project_id
  service            = "cloudbilling.googleapis.com"
  disable_on_destroy = false
  deletion_policy    = "PREVENT"
  lifecycle { prevent_destroy = true }
}

resource "google_project_service" "artifact_registry" {
  project            = google_project.dev.project_id
  service            = "artifactregistry.googleapis.com"
  disable_on_destroy = false
  deletion_policy    = "PREVENT"
  lifecycle { prevent_destroy = true }
}

resource "google_project_service" "cloud_run" {
  project            = google_project.dev.project_id
  service            = "run.googleapis.com"
  disable_on_destroy = false
  deletion_policy    = "PREVENT"
  lifecycle { prevent_destroy = true }
}

moved {
  from = google_project_service.ci["secretmanager.googleapis.com"]
  to   = google_project_service.secret_manager
}

resource "google_project_service" "secret_manager" {
  project            = google_project.dev.project_id
  service            = "secretmanager.googleapis.com"
  disable_on_destroy = false
  deletion_policy    = "PREVENT"
  lifecycle { prevent_destroy = true }
}

# Opt-in DEV Firestore foundation; never enable APIs just by adding source code.
resource "google_project_service" "firestore" {
  count              = var.firestore_dev_ready ? 1 : 0
  project            = google_project.dev.project_id
  service            = "firestore.googleapis.com"
  disable_on_destroy = false
  deletion_policy    = "PREVENT"
  lifecycle { prevent_destroy = true }
}
