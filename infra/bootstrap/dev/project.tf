resource "google_project" "dev" {
  project_id      = var.project_id
  name            = "Estrada Engineering DEV"
  billing_account = var.observed_project.billing_account
  org_id          = var.observed_project.org_id
  folder_id       = var.observed_project.folder_id
  labels          = var.observed_project.labels
  deletion_policy = "PREVENT"

  # Do not set auto_create_network=false: that could enable Compute and
  # delete a network. This root is for adoption of an existing project.
  lifecycle {
    prevent_destroy = true
    precondition {
      condition     = var.adoption_evidence_confirmed
      error_message = "Confirm actual metadata and the authorized import inventory before adopting resources."
    }
    postcondition {
      condition     = self.number == "97813242603"
      error_message = "The imported project number does not match the owner's DEV inventory."
    }
  }
}
