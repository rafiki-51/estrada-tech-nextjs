resource "google_project_service" "cloud_scheduler" {
  project            = google_project.dev.project_id
  service            = "cloudscheduler.googleapis.com"
  disable_on_destroy = false
  deletion_policy    = "PREVENT"
  lifecycle { prevent_destroy = true }
}

resource "google_service_account" "contact_notification_scheduler" {
  project         = google_project.dev.project_id
  account_id      = "sa-contact-scheduler-dev"
  display_name    = "DEV contact notification scheduler"
  description     = "OAuth identity for invoking the DEV contact notification job"
  deletion_policy = "PREVENT"
  lifecycle { prevent_destroy = true }
}

resource "google_project_iam_custom_role" "contact_notification_scheduler_run" {
  project     = google_project.dev.project_id
  role_id     = "contactNotificationSchedulerRunDev"
  title       = "DEV contact notification execution"
  permissions = ["run.jobs.run"]
}

# The job already exists. Its IAM is managed here with the bootstrap identity.
resource "google_cloud_run_v2_job_iam_member" "contact_notification_scheduler" {
  project  = google_project.dev.project_id
  location = var.region
  name     = "estrada-contact-notifications-dev"
  role     = google_project_iam_custom_role.contact_notification_scheduler_run.name
  member   = google_service_account.contact_notification_scheduler.member
}

resource "google_service_account_iam_member" "terraform_contact_scheduler_user" {
  service_account_id = google_service_account.contact_notification_scheduler.name
  role               = "roles/iam.serviceAccountUser"
  member             = google_service_account.terraform.member
}

resource "google_project_iam_custom_role" "contact_notification_scheduler_update" {
  project = google_project.dev.project_id
  role_id = "contactNotificationSchedulerManageDev"
  title   = "DEV Scheduler job configuration"
  permissions = [
    "cloudscheduler.jobs.create",
    "cloudscheduler.jobs.enable",
    "cloudscheduler.jobs.fullView",
    "cloudscheduler.jobs.get",
    "cloudscheduler.jobs.pause",
    "cloudscheduler.jobs.update",
  ]
}

resource "google_project_iam_member" "terraform_contact_scheduler_update" {
  project    = google_project.dev.project_id
  role       = google_project_iam_custom_role.contact_notification_scheduler_update.name
  member     = google_service_account.terraform.member
  depends_on = [google_project_service.cloud_scheduler]
}
