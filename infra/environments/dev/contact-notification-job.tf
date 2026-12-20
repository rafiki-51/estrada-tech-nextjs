variable "contact_notification_event_id" {
  description = "Explicitly authorized DEV technical event ID. Null leaves manual mode disabled."
  type        = string
  default     = null

  validation {
    condition = var.contact_notification_event_id == null || can(regex(
      "^notify-dev-[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$",
      var.contact_notification_event_id,
    ))
    error_message = "Provide a notify-dev UUIDv4 event ID or null to disable sending."
  }
}

variable "contact_notification_batch_enabled" {
  description = "Enable DEV technical batch processing."
  type        = bool
  default     = false
  nullable    = false

  validation {
    condition     = !var.contact_notification_batch_enabled || var.contact_notification_event_id == null
    error_message = "Batch mode requires contact_notification_event_id to be null."
  }
}

locals {
  contact_notification_job_name = "estrada-contact-notifications-dev"
  contact_notification_enabled  = var.contact_notification_batch_enabled || var.contact_notification_event_id != null
  contact_notification_approval = {
    image              = "us-east1-docker.pkg.dev/estrada-engineering-dev/estrada-engineering/contact-notification@sha256:32d9c13f5ff63321ef75bf32a603c18890eb8ac1d6a8b28061e9ce5646518cd0"
    expected_job_name  = "estrada-contact-notifications-dev"
    project_id         = "estrada-engineering-dev"
    environment        = "dev"
    production_allowed = false
    expires_at         = "2027-02-15T00:00:00-06:00"
    glibc_version      = "2.36-9+deb12u15"
    residual_cves = [
      "CVE-2026-121757",
      "CVE-2026-124024",
      "CVE-2026-145112",
      "CVE-2026-146837",
      "CVE-2026-146838",
      "CVE-2026-148716",
      "CVE-2026-18374",
      "CVE-2026-19499",
      "CVE-2026-19542",
      "CVE-2026-5435",
      "CVE-2026-5450",
      "CVE-2026-5928",
      "CVE-2026-6238",
      "CVE-2026-6368",
      "CVE-2026-6791",
      "CVE-2026-77117",
      "CVE-2026-80489",
      "CVE-2026-84243",
      "CVE-2026-8674",
      "CVE-2026-86805",
      "CVE-2026-89092",
      "CVE-2026-95818",
    ]
  }
}

resource "google_cloud_run_v2_job" "contact_notification" {
  project             = var.project_id
  location            = var.region
  name                = local.contact_notification_job_name
  deletion_protection = true

  template {
    task_count  = 1
    parallelism = 1

    template {
      service_account = "sa-contact-notification-dev@${var.project_id}.iam.gserviceaccount.com"
      max_retries     = 0
      timeout         = "60s"

      containers {
        image = local.contact_notification_approval.image

        resources {
          limits = {
            cpu    = "1"
            memory = "512Mi"
          }
        }

        env {
          name  = "APP_ENV"
          value = local.contact_notification_approval.environment
        }
        env {
          name  = "APP_BUILD_PROFILE"
          value = "review"
        }
        env {
          name  = "NODE_ENV"
          value = "production"
        }
        env {
          name  = "CONTACT_FIRESTORE_PROJECT"
          value = var.project_id
        }
        env {
          name  = "CONTACT_NOTIFICATION_ENABLED"
          value = local.contact_notification_enabled ? "1" : "0"
        }
        env {
          name  = "CONTACT_NOTIFICATION_BATCH"
          value = var.contact_notification_batch_enabled ? "1" : "0"
        }
        env {
          name  = "CONTACT_COMMERCIAL_NOTIFICATION"
          value = var.contact_commercial_notification_enabled ? "1" : "0"
        }
        dynamic "env" {
          for_each = var.contact_notification_event_id[*]
          content {
            name  = "CONTACT_NOTIFICATION_EVENT_ID"
            value = env.value
          }
        }
        env {
          name = "CONTACT_RESEND_API_KEY"
          value_source {
            secret_key_ref {
              secret  = "contact-resend-api-key"
              version = "1"
            }
          }
        }
      }
    }
  }

  lifecycle {
    precondition {
      condition = (
        var.project_id == local.contact_notification_approval.project_id &&
        local.contact_notification_approval.environment == "dev" &&
        !local.contact_notification_approval.production_allowed &&
        timecmp(plantimestamp(), local.contact_notification_approval.expires_at) < 0
      )
      error_message = "The digest-specific glibc risk acceptance applies only to DEV and expires on 2027-02-15 at 00:00 Costa Rica time."
    }
    precondition {
      condition     = !local.contact_notification_enabled || local.contact_notification_job_name == local.contact_notification_approval.expected_job_name
      error_message = "Sending requires an approved image whose processor accepts the configured Cloud Run Job name."
    }
  }
}
