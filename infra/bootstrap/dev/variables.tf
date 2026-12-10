variable "project_id" {
  type     = string
  default  = "estrada-engineering-dev"
  nullable = false
  validation {
    condition     = var.project_id == "estrada-engineering-dev"
    error_message = "This root can only manage the approved Estrada DEV project."
  }
}

variable "region" {
  type     = string
  default  = "us-east1"
  nullable = false
  validation {
    condition     = var.region == "us-east1"
    error_message = "The existing state buckets are in us-east1; do not relocate them."
  }
}

variable "adoption_evidence_confirmed" {
  description = "Keep false until actual metadata, budget identity and the import inventory are reviewed by the owner. This is a procedural guard, not authentication or a substitute for import/plan review."
  type        = bool
  default     = false
  nullable    = false
  validation {
    condition     = var.adoption_evidence_confirmed
    error_message = "Adoption is blocked: obtain and review real metadata and explicit authorization before setting this to true."
  }
}

variable "observed_project" {
  description = "Required actual project metadata. Explicit null parent IDs mean verified no parent, not unknown. No fabricated labels or billing account."
  type = object({
    billing_account = string
    org_id          = string
    folder_id       = string
    labels          = map(string)
  })
  nullable = false
  validation {
    condition = (
      can(regex("^[A-F0-9]{6}-[A-F0-9]{6}-[A-F0-9]{6}$", var.observed_project.billing_account)) &&
      !(var.observed_project.org_id != null && var.observed_project.folder_id != null) &&
      (var.observed_project.org_id == null ? true : can(regex("^[0-9]+$", var.observed_project.org_id))) &&
      (var.observed_project.folder_id == null ? true : can(regex("^[0-9]+$", var.observed_project.folder_id))) &&
      var.observed_project.labels != null
    )
    error_message = "Provide a real billing account, actual labels and at most one numeric parent ID (or both null after verification)."
  }
}

variable "observed_bucket_labels" {
  description = "Actual labels for BOTH buckets, including explicitly verified empty maps. Other unmodeled bucket settings must be reviewed before adoption."
  type = object({
    bootstrap  = map(string)
    operations = map(string)
  })
  nullable = false
  validation {
    condition     = var.observed_bucket_labels.bootstrap != null && var.observed_bucket_labels.operations != null
    error_message = "Both observed label maps must be explicitly supplied."
  }
}

variable "observed_service_account" {
  description = "Actual SA description (null if absent) and disabled status; no guessed defaults."
  type = object({
    description = string
    disabled    = bool
  })
  nullable = false
  validation {
    condition     = var.observed_service_account.disabled != null
    error_message = "Supply the observed disabled status."
  }
}

variable "operator_member" {
  description = "Exact existing human Token Creator member from SA IAM, supplied privately; no new grant or Owner management."
  type        = string
  nullable    = false
  validation {
    condition     = can(regex("^user:[^<>[:space:]]+@[^<>[:space:]]+$", var.operator_member))
    error_message = "Provide the confirmed existing user:<email> member, not a placeholder, group or SA."
  }
}

variable "observed_budget" {
  description = "Required actual budget ID/filter/notification metadata. This initial adapter only accepts the reported monthly DEV-only budget without label/custom-period filters. Stop and extend reviewed code if actual settings differ."
  type = object({
    id                     = string
    projects               = set(string)
    services               = set(string)
    resource_ancestors     = set(string)
    subaccounts            = set(string)
    has_label_filter       = bool
    calendar_period        = string
    credit_types_treatment = string
    credit_types           = set(string)
    ownership_scope        = string
    all_updates_rule = object({
      pubsub_topic                     = string
      schema_version                   = string
      monitoring_notification_channels = set(string)
      enable_project_level_recipients  = bool
    })
  })
  nullable = false
  validation {
    condition = (
      can(regex("^[A-Za-z0-9_-]+$", var.observed_budget.id)) &&
      var.observed_budget.projects == toset(["projects/97813242603"]) &&
      var.observed_budget.services != null &&
      var.observed_budget.resource_ancestors != null &&
      var.observed_budget.subaccounts != null &&
      var.observed_budget.has_label_filter == false &&
      var.observed_budget.calendar_period == "MONTH" &&
      contains(["INCLUDE_ALL_CREDITS", "EXCLUDE_ALL_CREDITS", "INCLUDE_SPECIFIED_CREDITS"], var.observed_budget.credit_types_treatment) &&
      contains(["OWNERSHIP_SCOPE_UNSPECIFIED", "ALL_USERS", "BILLING_ACCOUNT"], var.observed_budget.ownership_scope) &&
      var.observed_budget.credit_types != null
    )
    error_message = "Real budget identity/settings are required. Unexpected project scope, labels, period or unknown fields block adoption; do not alter the existing budget to fit these inputs."
  }
  validation {
    condition = var.observed_budget.credit_types_treatment == "INCLUDE_SPECIFIED_CREDITS" ? (
      try(length(var.observed_budget.credit_types) > 0, false)
      ) : (
      try(length(var.observed_budget.credit_types) == 0, false)
    )
    error_message = "Credit types must match the observed credit treatment."
  }
}
