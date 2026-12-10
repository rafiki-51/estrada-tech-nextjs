# Configuration identifiers only; these outputs do not prove cloud resources
# exist, authentication works, or that any provider request was made.
output "configured_project_id" {
  value = var.project_id
}

output "configured_region" {
  value = var.region
}
