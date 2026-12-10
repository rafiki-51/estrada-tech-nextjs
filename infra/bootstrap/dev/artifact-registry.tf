# Decision A: the administrative root owns repository lifecycle and future IAM.
# No repository IAM grants: existing inherited project permissions still apply.
resource "google_artifact_registry_repository" "docker" {
  project         = google_project.dev.project_id
  location        = var.region
  repository_id   = "estrada-engineering"
  format          = "DOCKER"
  mode            = "STANDARD_REPOSITORY"
  deletion_policy = "PREVENT"

  # Omit kms_key_name to use Google-managed encryption, without Cloud KMS.
  docker_config {
    immutable_tags = true
  }

  # Explicit opt-out; no scanning APIs or paid scanning services are enabled.
  vulnerability_scanning_config {
    enablement_config = "DISABLED"
  }

  # No cleanup policies. Any future policy must be reviewed separately.
  lifecycle { prevent_destroy = true }

  depends_on = [google_project_service.artifact_registry]
}
