# This is a procedural enforcement guard, not an IAM boundary against admins
# who can edit HCL, the approved release or the local verification snapshot.
variable "image" {
  type     = string
  nullable = false
  validation {
    condition     = can(regex("^us-east1-docker\\.pkg\\.dev/estrada-engineering-dev/estrada-engineering/estrada-engineering@sha256:[a-f0-9]{64}$", var.image))
    error_message = "DEV requires an exact platform digest in the approved repository."
  }
}

locals {
  release_record = jsondecode(file("${path.module}/../../../release/dev.json"))
  # Manual owner-approved baseline (owner acceptance 2026-12-13). Rotating this
  # exact digest requires explicit approval; CI candidate verification is unchanged.
  existing_image = "us-east1-docker.pkg.dev/estrada-engineering-dev/estrada-engineering/estrada-engineering@sha256:3209f1e40fec89dce4d9dbe123a6d93cbb8404221b72798fc23d348679a6e113"
  # No path supplied by the candidate is read. Online verification is performed
  # by the trusted promotion tool BEFORE a plan, never in a provisioner.
  promotion_snapshot = try(jsondecode(file("${path.module}/.promotion/verified.json")), null)
  baseline_authorized = try(
    local.release_record.kind == "existing-approved" &&
    var.image == local.existing_image &&
    local.release_record.expiresAt == "2027-01-08T00:00:00-06:00" &&
    timecmp(plantimestamp(), local.release_record.expiresAt) < 0,
    false
  )
  candidate_authorized = try(
    local.release_record.kind == "verified-candidate" &&
    local.release_record.verificationSha256 == filesha256("${path.module}/.promotion/verified.json") &&
    local.promotion_snapshot.image == var.image &&
    local.promotion_snapshot.promotable == true &&
    local.promotion_snapshot.publicationAllowed == true &&
    local.promotion_snapshot.releaseDecisionSha256 == local.release_record.decisionSha256 &&
    local.promotion_snapshot.verifiedAt != null &&
    timecmp(local.promotion_snapshot.verifiedAt, plantimestamp()) <= 0 &&
    timecmp(plantimestamp(), local.promotion_snapshot.expiresAt) < 0,
    false
  )
  release_authorized = try(
    local.release_record.schemaVersion == 1 && local.release_record.image == var.image &&
    (local.baseline_authorized || local.candidate_authorized),
    false
  )
}
