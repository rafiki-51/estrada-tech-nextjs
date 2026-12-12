# Rules API is already enabled (read-only preflight). No API or IAM changes.
# This release applies only to (default); server SDK operations still use IAM.
resource "google_firebaserules_ruleset" "contact_deny_all" {
  count           = var.firestore_dev_ready ? 1 : 0
  project         = google_project.dev.project_id
  deletion_policy = "PREVENT"

  source {
    # Initial creation used explicit FIREBASE_RULES (see migration log section 67).
    # Rules API omits language on reads; keep its normalized representation here
    # to avoid a spurious replacement. Any future recreation requires the same
    # reviewed creation step; do not remove destruction protections or mask drift.
    files {
      name    = "firestore.rules"
      content = file("${path.module}/firestore.rules")
    }
  }

  lifecycle {
    prevent_destroy = true
  }
  depends_on = [google_firestore_database.contact]
}

resource "google_firebaserules_release" "contact_deny_all" {
  count           = var.firestore_dev_ready ? 1 : 0
  project         = google_project.dev.project_id
  name            = "cloud.firestore"
  ruleset_name    = "projects/${google_project.dev.project_id}/rulesets/${google_firebaserules_ruleset.contact_deny_all[0].name}"
  deletion_policy = "PREVENT"

  lifecycle {
    prevent_destroy = true
  }
}
