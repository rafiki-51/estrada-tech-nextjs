resource "google_service_account" "contact_notification" {
  project         = google_project.dev.project_id
  account_id      = "sa-contact-notification-dev"
  display_name    = "DEV contact notification job"
  description     = "Runtime identity for the DEV contact notification processor"
  disabled        = false
  deletion_policy = "PREVENT"
  lifecycle { prevent_destroy = true }
}

resource "google_secret_manager_secret_iam_member" "contact_notification_resend" {
  secret_id = google_secret_manager_secret.contact_resend_api_key.id
  role      = "roles/secretmanager.secretAccessor"
  member    = google_service_account.contact_notification.member
}

resource "google_project_iam_custom_role" "contact_notification_firestore" {
  count = var.firestore_dev_ready ? 1 : 0

  project     = google_project.dev.project_id
  role_id     = "contactNotificationFirestoreDev"
  title       = "DEV contact notification transactions"
  description = "Read and update existing documents in Firestore transactions"
  permissions = [
    "datastore.databases.get",
    "datastore.entities.get",
    "datastore.entities.list",
    "datastore.entities.update",
  ]
  stage = "GA"

  lifecycle { prevent_destroy = true }
}

resource "google_project_iam_member" "contact_notification_firestore" {
  count = var.firestore_dev_ready ? 1 : 0

  project = google_project.dev.project_id
  role    = google_project_iam_custom_role.contact_notification_firestore[0].name
  member  = google_service_account.contact_notification.member
  condition {
    title       = "contact-notification-dev-database-only"
    description = "Limit notification transactions to the DEV contact database"
    expression  = "resource.name == \"${google_firestore_database.contact[0].id}\""
  }

  lifecycle { prevent_destroy = true }
}

resource "google_service_account_iam_member" "terraform_contact_notification_user" {
  service_account_id = google_service_account.contact_notification.name
  role               = "roles/iam.serviceAccountUser"
  member             = google_service_account.terraform.member
  lifecycle { prevent_destroy = true }
}
