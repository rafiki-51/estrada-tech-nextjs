variable "contact_notification_scheduler_enabled" {
  description = "Resume the DEV contact notification schedule after validating batch processing."
  type        = bool
  default     = false
  nullable    = false

  validation {
    condition     = !var.contact_notification_scheduler_enabled || var.contact_notification_batch_enabled
    error_message = "The contact notification schedule requires batch mode."
  }
}

resource "google_cloud_scheduler_job" "contact_notification" {
  project          = var.project_id
  region           = var.region
  name             = "estrada-contact-notifications-dev"
  description      = "Run the DEV technical notification batch every five minutes"
  schedule         = "*/5 * * * *"
  time_zone        = "America/Costa_Rica"
  paused           = !var.contact_notification_scheduler_enabled
  deletion_policy  = "PREVENT"
  attempt_deadline = "30s"

  # Omit retry_config: Google provider 7.46.1 drops an all-zero block.
  # Scheduler defaults retryCount and maxRetryDuration to zero, disabling retries.

  http_target {
    http_method = "POST"
    uri         = "https://run.googleapis.com/v2/${google_cloud_run_v2_job.contact_notification.id}:run"
    body        = base64encode("{}")
    headers     = { "Content-Type" = "application/json" }

    oauth_token {
      service_account_email = "sa-contact-scheduler-dev@${var.project_id}.iam.gserviceaccount.com"
      scope                 = "https://www.googleapis.com/auth/cloud-platform"
    }
  }
}
