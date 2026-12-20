variable "project_id" {
  type     = string
  default  = "estrada-engineering-dev"
  nullable = false
  validation {
    condition     = var.project_id == "estrada-engineering-dev"
    error_message = "Operational provider and backend are pinned to Estrada DEV."
  }
}

variable "region" {
  type     = string
  default  = "us-east1"
  nullable = false
  validation {
    condition     = var.region == "us-east1"
    error_message = "This root is prepared only for the approved DEV region."
  }
}

variable "contact_origin_probe_secret_version" {
  description = "Explicit version of the DEV probe key created outside Terraform. Null keeps the probe disabled."
  type        = string
  default     = null

  validation {
    condition     = var.contact_origin_probe_secret_version == null || can(regex("^[1-9][0-9]*$", var.contact_origin_probe_secret_version))
    error_message = "Use a positive numeric secret version or null to disable the probe."
  }
}

variable "contact_hmac_secret_version" {
  description = "Explicit version of the DEV contact HMAC key created outside Terraform. Null leaves CONTACT_HMAC_KEY unset."
  type        = string
  default     = null

  validation {
    condition     = var.contact_hmac_secret_version == null || can(regex("^[1-9][0-9]*$", var.contact_hmac_secret_version))
    error_message = "Use a positive numeric secret version or null to omit CONTACT_HMAC_KEY."
  }
}

variable "contact_commercial_notification_enabled" {
  description = "Queue new DEV contact requests and let the job email them. Requires images that support it and the commercial Firestore indexes."
  type        = bool
  default     = false
  nullable    = false
}
