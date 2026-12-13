resource "google_secret_manager_secret" "contact_origin_probe_key" {
  project   = google_project.dev.project_id
  secret_id = "contact-origin-probe-key"

  replication {
    auto {}
  }

  lifecycle {
    prevent_destroy = true
  }
  depends_on = [google_project_service.secret_manager]
}

resource "google_secret_manager_secret_iam_binding" "contact_origin_probe_runtime" {
  secret_id = google_secret_manager_secret.contact_origin_probe_key.id
  role      = "roles/secretmanager.secretAccessor"
  members   = [google_service_account.cloudrun_runtime.member]
}
