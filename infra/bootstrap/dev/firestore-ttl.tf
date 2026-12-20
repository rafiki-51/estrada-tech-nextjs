# TTL policies, disabled by default and controlled independently. Enabling one
# permanently deletes every document of the collection whose expiresAt is a past
# Timestamp, including those already expired. Deletion is asynchronous, and this
# database has neither PITR nor managed backups. Documents whose expiresAt is
# missing, null or not a Timestamp are never deleted.
#
# index_config is omitted on purpose: expiresAt keeps its inherited indexes and
# the composite indexes in firestore.tf are unaffected. Returning a variable to
# false removes only the policy; it does not restore deleted documents.

variable "firestore_contact_limits_ttl_enabled" {
  description = "Enables TTL on contactLimits.expiresAt (pseudonymous rate-limit windows only)."
  type        = bool
  default     = false
  nullable    = false

  validation {
    condition     = !var.firestore_contact_limits_ttl_enabled || var.firestore_dev_ready
    error_message = "TTL on contactLimits requires firestore_dev_ready = true."
  }
}

# contactRequests holds BOTH commercial requests and technical notification
# events: this policy applies to both. Do not enable it until the owner resolves:
# - commercial requests whose notification is still held, which would be deleted
#   on expiration without anyone having been notified;
# - technical events in manual_review and historical records without expiresAt;
# - the real administrative identity and the review of pending expirations.
# There is no authorized requeue mechanism. Anyone returning a terminal event to
# a pending state by hand must set expiresAt to null in that same write.
variable "firestore_contact_requests_ttl_enabled" {
  description = "Enables TTL on contactRequests.expiresAt. Affects commercial requests AND technical notification events; see the prerequisites in firestore-ttl.tf."
  type        = bool
  default     = false
  nullable    = false

  validation {
    condition     = !var.firestore_contact_requests_ttl_enabled || var.firestore_dev_ready
    error_message = "TTL on contactRequests requires firestore_dev_ready = true."
  }
}

resource "google_firestore_field" "contact_limits_ttl" {
  count = var.firestore_contact_limits_ttl_enabled ? 1 : 0

  project    = google_project.dev.project_id
  database   = google_firestore_database.contact[0].name
  collection = "contactLimits"
  field      = "expiresAt"

  ttl_config {}
}

resource "google_firestore_field" "contact_requests_ttl" {
  count = var.firestore_contact_requests_ttl_enabled ? 1 : 0

  project    = google_project.dev.project_id
  database   = google_firestore_database.contact[0].name
  collection = "contactRequests"
  field      = "expiresAt"

  ttl_config {}
}
