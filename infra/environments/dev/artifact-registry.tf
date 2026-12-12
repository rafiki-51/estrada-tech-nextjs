# Approved alternative A: repository lifecycle and IAM belong to bootstrap/dev.
# API, repository and approved image publishing/reading grants exist in bootstrap/dev.
# The Cloud Run service consumes the approved image by digest; no AR IAM here.
# This operational root must not declare AR resources, APIs or Custom Roles.
