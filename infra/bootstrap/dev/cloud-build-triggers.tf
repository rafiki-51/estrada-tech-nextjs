variable "ci_control" {
  description = "Reviewed control commit and VERIFIED tool evidence. Triggers stay disabled in this phase."
  type        = object({ control_commit = string, verification_sha256 = string })
  default     = null
  validation {
    condition = var.ci_control == null ? true : (
      can(regex("^[a-f0-9]{40}$", var.ci_control.control_commit)) &&
      can(regex("^[a-f0-9]{64}$", var.ci_control.verification_sha256))
    )
    error_message = "A real approved control commit and verification evidence hash are required."
  }
}

resource "google_cloudbuild_trigger" "dev" {
  for_each        = var.ci_control == null ? {} : local.ci_specs
  project         = var.project_id
  location        = var.region
  name            = each.key == "source" ? "estrada-dev-ci" : "estrada-dev-publish"
  disabled        = true
  service_account = each.key == "source" ? try(google_service_account.cloudbuild_ci[0].name, null) : google_service_account.image_publisher.name
  dynamic "repository_event_config" {
    for_each = each.key == "source" ? [1] : []
    content {
      repository = try(google_cloudbuildv2_repository.application_dev[0].id, null)
      push { branch = "^feature/corporate-redesign$" }
    }
  }
  dynamic "source_to_build" {
    for_each = each.key == "publisher" ? [1] : []
    content {
      repository = try(google_cloudbuildv2_repository.application_dev[0].id, null)
      ref        = var.ci_control.control_commit
      repo_type  = "GITHUB"
    }
  }
  included_files = each.key == "source" ? ["src/**", "public/**", "scripts/**", "tests/**", "Dockerfile", ".dockerignore", "package*.json", "*.config.*", "tsconfig.json"] : []
  substitutions = each.key == "publisher" ? {
    _SOURCE_BUILD_ID      = ""
    _CANDIDATE_GENERATION = ""
    _CANDIDATE_SHA256     = ""
  } : {}
  # JSON is a YAML subset. Both specs are consumed directly: there is no
  # independently maintained inline copy that can diverge from the YAML.
  build {
    timeout = each.value.timeout
    options { logging = each.value.options.logging }
    dynamic "step" {
      for_each = each.value.steps
      content {
        id = step.value.id
        # Literal digest in the API build definition: no overridable substitution.
        name       = try(local.ci_tools.controlImage.reference, "")
        entrypoint = step.value.entrypoint
        args       = step.value.args
        env        = step.value.env
      }
    }
  }
  lifecycle {
    prevent_destroy = true
    precondition {
      condition = try(
        local.ci_enabled && var.ci_github != null &&
        local.ci_tools.status == "VERIFIED" &&
        can(regex("@sha256:[a-f0-9]{64}$", local.ci_tools.controlImage.reference)) &&
        can(regex("^[a-f0-9]{64}$", local.ci_tools.trivy.binarySha256)) &&
        local.ci_tools.verificationEvidence.sha256 == var.ci_control.verification_sha256,
        false
      )
      error_message = "Blocked: missing actual foundation/GitHub metadata or independently verified privileged tool pins."
    }
    precondition {
      condition = (
        toset(keys(each.value)) == toset(["timeout", "options", "steps"]) &&
        toset(keys(each.value.options)) == toset(["logging"]) &&
        length(each.value.steps) == 1 &&
        toset(keys(each.value.steps[0])) == toset(["id", "name", "entrypoint", "args", "env"]) &&
        each.value.steps[0].name == "CONTROL_IMAGE_BOUND_BY_TERRAFORM" &&
        each.value.steps[0].entrypoint == "/usr/local/bin/node" &&
        each.value.steps[0].args == ["/opt/estrada-ci/scripts/ci/run.mjs", each.key] &&
        each.value.steps[0].env == ["EE_BUILD_ID=$BUILD_ID"] &&
        each.value.options.logging == "CLOUD_LOGGING_ONLY"
      )
      error_message = "Privileged YAML contract changed; no candidate scripts, extra steps, environment injection or alternate entrypoint allowed."
    }
  }
}
