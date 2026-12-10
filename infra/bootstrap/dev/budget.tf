# Import the actual billingAccounts/<account>/budgets/<id> first.
# The ID is NOT configurable on this resource: validate it after import.
resource "google_billing_budget" "dev" {
  billing_account = google_project.dev.billing_account
  display_name    = "Estrada Engineering DEV - Budget"
  ownership_scope = var.observed_budget.ownership_scope
  deletion_policy = "PREVENT"

  amount {
    specified_amount {
      currency_code = "USD"
      units         = "5"
      nanos         = 0
    }
  }

  budget_filter {
    projects               = var.observed_budget.projects
    services               = var.observed_budget.services
    resource_ancestors     = var.observed_budget.resource_ancestors
    subaccounts            = var.observed_budget.subaccounts
    calendar_period        = var.observed_budget.calendar_period
    credit_types_treatment = var.observed_budget.credit_types_treatment
    credit_types           = var.observed_budget.credit_types
  }

  dynamic "threshold_rules" {
    for_each = toset(["0.5", "0.8", "1.0"])
    content {
      threshold_percent = tonumber(threshold_rules.value)
      spend_basis       = "CURRENT_SPEND"
    }
  }

  # API notificationsRule={} is flattened to no all_updates_rule by 7.46.1.
  # Supply null in that case; do not synthesize a block or Pub/Sub channel.
  dynamic "all_updates_rule" {
    for_each = var.observed_budget.all_updates_rule == null ? [] : [var.observed_budget.all_updates_rule]
    content {
      pubsub_topic                     = all_updates_rule.value.pubsub_topic
      schema_version                   = all_updates_rule.value.schema_version
      monitoring_notification_channels = all_updates_rule.value.monitoring_notification_channels
      enable_project_level_recipients  = all_updates_rule.value.enable_project_level_recipients
      disable_default_iam_recipients   = false
    }
  }

  lifecycle {
    prevent_destroy = true
    postcondition {
      condition     = self.id == "billingAccounts/${var.observed_project.billing_account}/budgets/${var.observed_budget.id}"
      error_message = "Imported budget ID differs from the confirmed existing budget. Stop; do not create another budget."
    }
  }
}
