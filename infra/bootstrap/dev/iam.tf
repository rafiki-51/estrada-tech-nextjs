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
