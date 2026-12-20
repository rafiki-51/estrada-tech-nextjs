# Approved DEV artifact and build origin are deliberately fixed together.
# Never derive APP_ORIGIN from service.uri: the image already embeds this origin.
locals {
  cloud_run_name = "estrada-engineering-dev"
  runtime_sa     = "sa-cloudrun-runtime-dev@estrada-engineering-dev.iam.gserviceaccount.com"
  app_origin     = "https://estrada-engineering-dev-97813242603.us-east1.run.app"
  image          = var.image
}

# API, service identities and IAM belong to bootstrap/dev and already exist.
# Owner invoker membership must be added administratively AFTER service creation.
# No remote-state dependency or IAM policy ownership is introduced here.
resource "google_cloud_run_v2_service" "dev" {
  project              = var.project_id
  location             = var.region
  name                 = local.cloud_run_name
  ingress              = "INGRESS_TRAFFIC_ALL"
  invoker_iam_disabled = false
  deletion_protection  = true

  # External reachability supports the authenticated loopback proxy; IAM remains
  # mandatory. No allUsers/allAuthenticatedUsers binding is managed by this root.
  scaling {
    scaling_mode       = "AUTOMATIC"
    min_instance_count = 0
    max_instance_count = 2
  }

  template {
    service_account                  = local.runtime_sa
    max_instance_request_concurrency = 8
    timeout                          = "60s"

    containers {
      image = local.image
      ports {
        container_port = 8080
      }
      resources {
        limits = {
          cpu    = "1"
          memory = "512Mi"
        }
        cpu_idle          = true
        startup_cpu_boost = false
      }
      env {
        name  = "APP_ENV"
        value = "dev"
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
        name  = "APP_ORIGIN"
        value = local.app_origin
      }
      env {
        name  = "CONTACT_COMMERCIAL_NOTIFICATION"
        value = var.contact_commercial_notification_enabled ? "1" : "0"
      }
      dynamic "env" {
        for_each = var.contact_origin_probe_secret_version[*]
        content {
          name = "CONTACT_ORIGIN_PROBE_KEY"
          value_source {
            secret_key_ref {
              secret  = "contact-origin-probe-key"
              version = env.value
            }
          }
        }
      }
      dynamic "env" {
        for_each = var.contact_hmac_secret_version[*]
        content {
          name = "CONTACT_HMAC_KEY"
          value_source {
            secret_key_ref {
              secret  = "contact-hmac-key"
              version = env.value
            }
          }
        }
      }
    }
  }

  lifecycle {
    prevent_destroy = true
    precondition {
      condition     = local.release_authorized
      error_message = "Image selection blocked: release/evidence mismatch, expired approval or missing trusted promotion verification. Use the approved promotion procedure; never bypass this guard."
    }
  }
}
