variable "ci_github" {
  description = "ACTUAL metadata obtained after owner consent. Import existing connection before reconciliation; never supply OAuth content."
  type        = object({ connection_name = string, repository_name = string, remote_uri = string, installation_id = number, oauth_secret_version = string })
  default     = null
  validation {
    condition = var.ci_github == null ? true : (
      var.ci_github.installation_id > 0 &&
      can(regex("^https://github\\.com/[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+\\.git$", var.ci_github.remote_uri)) &&
      can(regex("^projects/estrada-engineering-dev/secrets/[A-Za-z0-9_-]+/versions/[1-9][0-9]*$", var.ci_github.oauth_secret_version)) &&
      can(regex("^[a-z][a-z0-9-]+$", var.ci_github.connection_name)) &&
      can(regex("^[a-z][a-z0-9-]+$", var.ci_github.repository_name))
    )
    error_message = "Only actual GitHub App installation and numeric secret version references are allowed; no token or placeholder."
  }
}

resource "google_cloudbuildv2_connection" "github_dev" {
  count    = var.ci_github == null ? 0 : 1
  project  = var.project_id
  location = var.region
  name     = var.ci_github.connection_name
  github_config {
    app_installation_id = var.ci_github.installation_id
    authorizer_credential {
      oauth_token_secret_version = var.ci_github.oauth_secret_version
    }
  }
  lifecycle {
    prevent_destroy = true
    precondition {
      condition     = local.ci_enabled
      error_message = "Prepare the reviewed CI foundation and import the owner-consented connection first."
    }
  }
  depends_on = [google_project_service.ci, google_project_service.secret_manager]
}

resource "google_cloudbuildv2_repository" "application_dev" {
  count             = var.ci_github == null ? 0 : 1
  project           = var.project_id
  location          = var.region
  name              = var.ci_github.repository_name
  parent_connection = google_cloudbuildv2_connection.github_dev[0].name
  remote_uri        = var.ci_github.remote_uri
  lifecycle { prevent_destroy = true }
}
# OAuth secret IAM and Cloud Build service-agent IAM are deliberately NOT
# guessed or duplicated here. Inspect the consent-created grants first.
