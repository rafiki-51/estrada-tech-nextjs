# Configuration identifiers only; these outputs do not prove cloud resources
# exist, authentication works, or that any provider request was made.
output "configured_project_id" {
  value = var.project_id
}

output "configured_region" {
  value = var.region
}

output "cloud_run" {
  description = "Service identifiers; compare actual URLs with the build origin after creation. Access still requires IAM."
  value = {
    id         = google_cloud_run_v2_service.dev.id
    name       = google_cloud_run_v2_service.dev.name
    uri        = google_cloud_run_v2_service.dev.uri
    urls       = google_cloud_run_v2_service.dev.urls
    app_origin = local.app_origin
    image      = local.image
    runtime_sa = local.runtime_sa
  }
}
