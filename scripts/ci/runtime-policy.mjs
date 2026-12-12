import assert from "node:assert/strict";
import { sha256 } from "./gates.mjs";
export const project = "estrada-engineering-dev";
export const origin = "https://estrada-engineering-dev-97813242603.us-east1.run.app";
export function resolvedCommit(build) {
  const p = build.sourceProvenance;
  const revision = p?.resolvedConnectedRepository?.revision ?? p?.resolvedRepoSource?.commitSha;
  assert.match(revision ?? "", /^[a-f0-9]{40}$/, "Source must resolve to an exact commit"); return revision;
}
export function verifyRuntime(build, trigger, kind, policy, { finished = false } = {}) {
  assert.equal(build.projectId, project); assert.equal(build.status, finished ? "SUCCESS" : "WORKING");
  assert.equal(build.buildTriggerId, trigger.id);
  assert.equal(trigger.name, kind === "source" ? "estrada-dev-ci" : "estrada-dev-publish");
  assert.equal(trigger.serviceAccount, policy[kind + "ServiceAccount"]); assert.equal(build.serviceAccount, trigger.serviceAccount);
  assert.equal(build.steps?.length, 1); assert.equal(trigger.build?.steps?.length, 1);
  const step = build.steps[0], spec = policy.specs[kind].steps[0];
  assert.equal(step.name, trigger.build.steps[0].name);
  assert.match(step.name, /^us-east1-docker\.pkg\.dev\/estrada-engineering-dev\/estrada-engineering\/ci-control@sha256:[a-f0-9]{64}$/);
  assert.equal(step.entrypoint, spec.entrypoint); assert.deepEqual(step.args, spec.args);
  assert.equal(build.options?.logging, "CLOUD_LOGGING_ONLY");
  assert.equal(trigger.build.timeout, policy.specs[kind].timeout);
  assert.equal(build.timeout, trigger.build.timeout);
  assert.ok(!build.secrets?.length && !build.availableSecrets && !step.secretEnv?.length && !step.volumes?.length, "Unexpected credential or mount config");
  assert.ok(!step.script && !build.options?.automapSubstitutions && !step.automapSubstitutions, "Unexpected executable/environment override");
  const expectedEnv = ["EE_BUILD_ID=$BUILD_ID"];
  // Every runtime argument except immutable BUILD_ID is obtained from verified
  // Build API metadata, not potentially overridden environment substitutions.
  assert.deepEqual(trigger.build.steps[0].env, expectedEnv);
  assert.ok(JSON.stringify(step.env) === JSON.stringify(expectedEnv) || JSON.stringify(step.env) === JSON.stringify([`EE_BUILD_ID=${build.id}`]));
  assert.ok(!step.allowFailure && !step.allowExitCodes?.length, "Failure cannot be ignored");
  assert.deepEqual(build.options?.volumes ?? [], []);
  assert.equal(policy.status, "VERIFIED_DEPENDENCIES");
  assert.match(policy.controlCommit ?? "", /^[a-f0-9]{40}$/);
  assert.ok(policy.buckets.candidates !== policy.buckets.evidence);
  for (const b of Object.values(policy.buckets)) assert.match(b, /^estrada-[a-z0-9-]+$/);
  if (kind === "source") {
    assert.equal(build.substitutions?.BRANCH_NAME, "feature/corporate-redesign");
    assert.equal(build.sourceProvenance?.resolvedConnectedRepository?.repository, policy.repositoryResource);
    assert.equal(trigger.repositoryEventConfig?.repository, policy.repositoryResource);
    assert.equal(trigger.repositoryEventConfig?.push?.branch, "^feature/corporate-redesign$");
  }
  return { controlImage: step.name, controlCommit: policy.controlCommit, configHash: sha256(JSON.stringify(trigger.build)) };
}
