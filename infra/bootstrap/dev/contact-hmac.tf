resource "google_secret_manager_secret" "contact_hmac_key" {
  project   = google_project.dev.project_id
  secret_id = "contact-hmac-key"

  replication {
    auto {}
  }

  lifecycle {
    prevent_destroy = true
  }
  depends_on = [google_project_service.secret_manager]
}

resource "google_secret_manager_secret_iam_binding" "contact_hmac_runtime" {
  secret_id = google_secret_manager_secret.contact_hmac_key.id
  role      = "roles/secretmanager.secretAccessor"
  members   = [google_service_account.cloudrun_runtime.member]
}
