# Non-authoritative members only. Preserve Owner, legacy storage roles and
# all other existing members. No SA keys or AR administration roles.
resource "google_service_account_iam_member" "operator_token_creator" {
  service_account_id = google_service_account.terraform.name
  role               = "roles/iam.serviceAccountTokenCreator"
  member             = var.operator_member
  lifecycle { prevent_destroy = true }
}

resource "google_storage_bucket_iam_member" "operations_state" {
  bucket = google_storage_bucket.operations.name
  role   = "roles/storage.objectAdmin"
  member = google_service_account.terraform.member
  lifecycle { prevent_destroy = true }
}

# Approved quota/API-use permission only; does not allow API enablement or IAM
# administration. Keep this additive member separate from existing grants.
resource "google_project_iam_member" "terraform_service_usage" {
  project = google_project.dev.project_id
  role    = "roles/serviceusage.serviceUsageConsumer"
  member  = google_service_account.terraform.member
  lifecycle { prevent_destroy = true }
}

# Project scope is required for initial service creation. No Run IAM admin.
resource "google_project_iam_member" "terraform_cloud_run_developer" {
  project = google_project.dev.project_id
  role    = "roles/run.developer"
  member  = google_service_account.terraform.member
  lifecycle { prevent_destroy = true }
  depends_on = [google_project_service.cloud_run]
}

# actAs only on the unprivileged runtime SA; not Token Creator.
resource "google_service_account_iam_member" "terraform_runtime_user" {
  service_account_id = google_service_account.cloudrun_runtime.name
  role               = "roles/iam.serviceAccountUser"
  member             = google_service_account.terraform.member
  lifecycle { prevent_destroy = true }
}

resource "google_artifact_registry_repository_iam_member" "terraform_image_reader" {
  project    = google_artifact_registry_repository.docker.project
  location   = google_artifact_registry_repository.docker.location
  repository = google_artifact_registry_repository.docker.repository_id
  role       = "roles/artifactregistry.reader"
  member     = google_service_account.terraform.member
  lifecycle { prevent_destroy = true }
}

resource "google_artifact_registry_repository_iam_member" "publisher_image_writer" {
  project    = google_artifact_registry_repository.docker.project
  location   = google_artifact_registry_repository.docker.location
  repository = google_artifact_registry_repository.docker.repository_id
  role       = "roles/artifactregistry.writer"
  member     = google_service_account.image_publisher.member
  lifecycle { prevent_destroy = true }
}

# Reuse the privately confirmed owner input; no personal identity in source.
resource "google_service_account_iam_member" "operator_publisher_token_creator" {
  service_account_id = google_service_account.image_publisher.name
  role               = "roles/iam.serviceAccountTokenCreator"
  member             = var.operator_member
  lifecycle { prevent_destroy = true }
}

# Runtime has no roles. Cloud Run's Google-managed service agent pulls images
# in the same project through its service role; do not grant that role here.
# The operational service now exists. Keep its IAM in this administrative root,
# without reading operational state or taking ownership of the service itself.
resource "google_cloud_run_v2_service_iam_member" "owner_invoker" {
  project  = var.project_id
  location = var.region
  name     = "estrada-engineering-dev"
  role     = "roles/run.invoker"
  member   = var.operator_member
  lifecycle { prevent_destroy = true }
}
