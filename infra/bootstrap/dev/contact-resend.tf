resource "google_secret_manager_secret" "contact_resend_api_key" {
  project   = google_project.dev.project_id
  secret_id = "contact-resend-api-key"

  replication {
    auto {}
  }

  lifecycle {
    prevent_destroy = true
  }
  depends_on = [google_project_service.secret_manager]
}
