output "project_id" {
  value = google_project.dev.project_id
}

output "project_number" {
  value = google_project.dev.number
}

output "terraform_service_account" {
  value = google_service_account.terraform.email
}

output "state_locations" {
  value = {
    bootstrap  = "gs://${google_storage_bucket.bootstrap.name}/bootstrap/dev"
    operations = "gs://${google_storage_bucket.operations.name}/foundation/dev"
  }
}

output "artifact_registry" {
  description = "Administrative Docker repository identity and image path; no credentials."
  value = {
    id          = google_artifact_registry_repository.docker.id
    project_id  = google_artifact_registry_repository.docker.project
    location    = google_artifact_registry_repository.docker.location
    repository  = google_artifact_registry_repository.docker.repository_id
    docker_path = "${google_artifact_registry_repository.docker.location}-docker.pkg.dev/${google_artifact_registry_repository.docker.project}/${google_artifact_registry_repository.docker.repository_id}"
  }
}
