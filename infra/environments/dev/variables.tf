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
