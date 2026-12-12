# All additions are opt-in. Missing real identifiers never produce guessed
# buckets/connections/triggers. No cloud work is authorized by this source file.
variable "ci_foundation" {
  type    = object({ candidates_bucket = string, evidence_bucket = string })
  default = null
  validation {
    condition = var.ci_foundation == null ? true : (
      can(regex("^estrada-[a-z0-9-]+$", var.ci_foundation.candidates_bucket)) &&
      can(regex("^estrada-[a-z0-9-]+$", var.ci_foundation.evidence_bucket)) &&
      var.ci_foundation.candidates_bucket != var.ci_foundation.evidence_bucket &&
      !contains(["estrada-dev-tfstate-bootstrap-97813242603", "estrada-dev-tfstate-operations-97813242603"], var.ci_foundation.candidates_bucket) &&
      !contains(["estrada-dev-tfstate-bootstrap-97813242603", "estrada-dev-tfstate-operations-97813242603"], var.ci_foundation.evidence_bucket)
    )
    error_message = "Provide distinct, owner-confirmed Estrada CI buckets; never use state buckets."
  }
}

locals {
  ci_enabled = var.ci_foundation != null
  ci_buckets = local.ci_enabled ? {
    candidates = var.ci_foundation.candidates_bucket
    evidence   = var.ci_foundation.evidence_bucket
  } : {}
  ci_specs = {
    source    = jsondecode(file("${path.module}/../../../cloudbuild.dev.yaml"))
    publisher = jsondecode(file("${path.module}/../../../cloudbuild.publish.yaml"))
  }
  ci_tools = jsondecode(file("${path.module}/../../../security/ci-tools.json"))
}

resource "google_project_service" "ci" {
  for_each           = local.ci_enabled ? toset(["cloudbuild.googleapis.com", "secretmanager.googleapis.com"]) : toset([])
  project            = var.project_id
  service            = each.key
  disable_on_destroy = false
  deletion_policy    = "PREVENT"
  lifecycle { prevent_destroy = true }
}

resource "google_service_account" "cloudbuild_ci" {
  count           = local.ci_enabled ? 1 : 0
  project         = var.project_id
  account_id      = "sa-cloudbuild-ci-dev"
  display_name    = "DEV unprivileged source CI"
  description     = "Build candidates only; no publication, impersonation, Cloud Run or state access"
  deletion_policy = "PREVENT"
  lifecycle { prevent_destroy = true }
  depends_on = [google_project_service.ci]
}

resource "google_storage_bucket" "ci" {
  for_each                    = local.ci_buckets
  project                     = var.project_id
  name                        = each.value
  location                    = var.region
  storage_class               = "STANDARD"
  uniform_bucket_level_access = true
  public_access_prevention    = "enforced"
  force_destroy               = false
  # No lifecycle deletion, irreversible retention lock or modification of
  # historical artifacts. Proposed review windows: TAR 7d / evidence >=90d.
  lifecycle { prevent_destroy = true }
}

locals {
  ci_object_grants = local.ci_enabled ? {
    source_candidates = { bucket = "candidates", role = "roles/storage.objectCreator", member = google_service_account.cloudbuild_ci[0].member }
    publisher_read    = { bucket = "candidates", role = "roles/storage.objectViewer", member = google_service_account.image_publisher.member }
    publisher_receipt = { bucket = "evidence", role = "roles/storage.objectCreator", member = google_service_account.image_publisher.member }
  } : {}
}
resource "google_storage_bucket_iam_member" "ci" {
  for_each = local.ci_object_grants
  bucket   = google_storage_bucket.ci[each.value.bucket].name
  role     = each.value.role
  member   = each.value.member
  lifecycle { prevent_destroy = true }
}
resource "google_project_iam_member" "ci_logs" {
  for_each = local.ci_enabled ? {
    source    = google_service_account.cloudbuild_ci[0].member
    publisher = google_service_account.image_publisher.member
  } : {}
  project = var.project_id
  role    = "roles/logging.logWriter"
  member  = each.value
  lifecycle { prevent_destroy = true }
}
resource "google_project_iam_member" "publisher_build_metadata" {
  count   = local.ci_enabled ? 1 : 0
  project = var.project_id
  role    = "roles/cloudbuild.builds.viewer"
  member  = google_service_account.image_publisher.member
  lifecycle { prevent_destroy = true }
}
resource "google_project_iam_member" "source_build_metadata" {
  count   = local.ci_enabled ? 1 : 0
  project = var.project_id
  role    = "roles/cloudbuild.builds.viewer"
  member  = google_service_account.cloudbuild_ci[0].member
  lifecycle { prevent_destroy = true }
}

# Needed only if the verified control image is stored in our private repo.
# Reader never permits publication; the source identity gets no Writer role.
resource "google_artifact_registry_repository_iam_member" "ci_control_reader" {
  count      = local.ci_enabled && var.ci_control != null ? 1 : 0
  project    = var.project_id
  location   = var.region
  repository = google_artifact_registry_repository.docker.repository_id
  role       = "roles/artifactregistry.reader"
  member     = google_service_account.cloudbuild_ci[0].member
  lifecycle { prevent_destroy = true }
}

output "ci_preparation" {
  description = "Configuration only. Null inputs intentionally block adoption/activation."
  value = {
    foundation_configured = local.ci_enabled
    connection_configured = var.ci_github != null
    triggers_configured   = var.ci_control != null
    triggers_disabled     = true
    tools_status          = local.ci_tools.status
  }
}
