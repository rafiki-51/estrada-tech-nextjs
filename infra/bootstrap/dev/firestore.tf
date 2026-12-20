# Administrative foundation only. No documents, SDK, worker or backend here.
# Before enabling: owner-authorized read-only inventory must confirm database
# absence (or separately approve adoption), IAM/rules and regional prices.
variable "firestore_dev_ready" {
  description = "Opt-in only after owner review of existing databases, restrictive client access and us-east1 costs. This procedural guard does not authorize a plan/apply or authenticate callers."
  type        = bool
  default     = false
  nullable    = false
}

locals {
  firestore_database_id = "(default)"
  # Exact-document transactions only: no queries/list/delete or metadata admin.
  contact_firestore_permissions = [
    "datastore.databases.get",
    "datastore.entities.get",
    "datastore.entities.create",
    "datastore.entities.update",
  ]
}

resource "google_firestore_database" "contact" {
  count = var.firestore_dev_ready ? 1 : 0

  project                           = google_project.dev.project_id
  name                              = local.firestore_database_id
  location_id                       = "us-east1"
  type                              = "FIRESTORE_NATIVE"
  database_edition                  = "STANDARD"
  concurrency_mode                  = "PESSIMISTIC"
  delete_protection_state           = "DELETE_PROTECTION_ENABLED"
  deletion_policy                   = "PREVENT"
  point_in_time_recovery_enablement = "POINT_IN_TIME_RECOVERY_DISABLED"

  lifecycle {
    prevent_destroy = true
  }
  depends_on = [google_project_service.firestore]
}

resource "google_project_iam_custom_role" "contact_firestore_runtime" {
  count = var.firestore_dev_ready ? 1 : 0

  project     = google_project.dev.project_id
  role_id     = "contactFirestoreRuntimeDev"
  title       = "DEV contact document transactions"
  description = "Exact-document contact/rate-limit transactions; no list, delete, index, database or IAM administration"
  permissions = local.contact_firestore_permissions
  stage       = "GA"

  lifecycle {
    prevent_destroy = true
  }
}

# Firestore IAM Conditions restrict the database, not collections/fields.
# Server SDKs use IAM and bypass Security Rules. No public principal or client
# SDK access is granted; restrictive mobile/web rules require preflight review.
# Preserve existing IAM assignments: never use an authoritative IAM policy.
resource "google_project_iam_member" "contact_firestore_runtime" {
  count = var.firestore_dev_ready ? 1 : 0

  project = google_project.dev.project_id
  role    = google_project_iam_custom_role.contact_firestore_runtime[0].name
  member  = google_service_account.cloudrun_runtime.member
  condition {
    title       = "contact-dev-database-only"
    description = "Restrict server data operations to the DEV contact database; not collection-level isolation"
    expression  = "resource.name == \"${google_firestore_database.contact[0].id}\""
  }

  lifecycle {
    prevent_destroy = true
  }
}

# These collection indexes support the technical notification job queries in DEV.
resource "google_firestore_index" "contact_notification" {
  for_each = var.firestore_dev_ready ? toset([
    "notification.leaseUntil",
    "notification.retryAt",
    "notification.createdAt",
  ]) : toset([])

  project     = google_project.dev.project_id
  database    = google_firestore_database.contact[0].name
  collection  = "contactRequests"
  query_scope = "COLLECTION"

  dynamic "fields" {
    for_each = ["kind", "environment", "notification.state", each.value]
    content {
      field_path = fields.value
      order      = "ASCENDING"
    }
  }
}

# Commercial requests carry no environment field. The job queries them only when
# CONTACT_COMMERCIAL_NOTIFICATION is enabled; these indexes must exist before then.
resource "google_firestore_index" "contact_commercial_notification" {
  for_each = var.firestore_dev_ready ? toset([
    "notification.leaseUntil",
    "notification.retryAt",
    "notification.createdAt",
  ]) : toset([])

  project     = google_project.dev.project_id
  database    = google_firestore_database.contact[0].name
  collection  = "contactRequests"
  query_scope = "COLLECTION"

  dynamic "fields" {
    for_each = ["kind", "notification.state", each.value]
    content {
      field_path = fields.value
      order      = "ASCENDING"
    }
  }
}

# TTL policies live in firestore-ttl.tf and are disabled by default.
output "firestore_dev_preparation" {
  description = "Configuration and identity only; does not imply deployment, SDK compatibility or verified live IAM."
  value = {
    configured                = var.firestore_dev_ready
    database_id               = local.firestore_database_id
    database_resource         = try(google_firestore_database.contact[0].id, null)
    location                  = "us-east1"
    edition                   = "STANDARD"
    runtime_service_account   = google_service_account.cloudrun_runtime.email
    runtime_permissions       = local.contact_firestore_permissions
    ttl_configured            = var.firestore_contact_limits_ttl_enabled || var.firestore_contact_requests_ttl_enabled
    composite_indexes_managed = length(google_firestore_index.contact_notification) > 0
    pitr_enabled              = false
    backup_schedule_managed   = false
  }
}
