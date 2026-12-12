import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { allowedFiles, contextOwner, contextDigest, verifyContext, safeFile } from "../container-context.mjs";
import { sha256 } from "./gates.mjs";
import { resolvedCommit, origin } from "./runtime-policy.mjs";

export function prepareSource(root, target, build, policy) {
  const commit = resolvedCommit(build);
  assert.equal(build.sourceProvenance.resolvedConnectedRepository.repository, policy.repositoryResource);
  const config = { schemaVersion: 1, appEnv: "dev", profile: "review", origin, indexable: false, vercel: false };
  fs.mkdirSync(target, { recursive: false, mode: 0o700 });
  const files = [];
  for (const relative of allowedFiles("review")) {
    const bytes = fs.readFileSync(safeFile(root, relative));
    if (policy.sourceBaseline[relative]) assert.equal(sha256(bytes), policy.sourceBaseline[relative], "Unapproved source control/dependency change");
    const staged = relative === ".dockerignore" ? Buffer.concat([bytes, Buffer.from("\n# Approved REVIEW entry\n!src/content/project-candidates.ts\n")]) : bytes;
    const out = path.join(target, relative); fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, staged, { flag: "wx" });
    files.push({ path: relative, bytes: staged.length, sha256: sha256(staged), sourceHash: sha256(bytes) });
  }
  const receipt = { owner: contextOwner, schemaVersion: 1, config,
    provenance: { baseCommit: commit, branch: "feature/corporate-redesign", workingTreeDirty: false,
      includedNewFiles: [], includedModifiedFiles: [], sourceType: "cloud-build-connected-repository", sourceBuildId: build.id }, files };
  receipt.contextDigest = contextDigest(receipt);
  fs.writeFileSync(path.join(target, "build-context.json"), JSON.stringify(receipt, null, 2), { flag: "wx" });
  verifyContext(target);
  return receipt;
}

export async function buildCandidate({ root, work, build, policy, io, execute, inspect }) {
  const context = path.join(work, "context");
  const receipt = prepareSource(root, context, build, policy);
  assert.match(policy.buildkitImage ?? "", /^us-east1-docker\.pkg\.dev\/estrada-engineering-dev\/estrada-engineering\/ci-buildkit@sha256:[a-f0-9]{64}$/);
  const builder = "ee-" + build.id;
  execute("buildx", ["create", "--name", builder, "--driver", "docker-container", "--driver-opt", "image=" + policy.buildkitImage]);
  const archive = path.join(work, "candidate.tar");
  try {
    execute("buildx", ["build", "--builder", builder, "--platform", "linux/amd64", "--output", "type=oci,dest=" + archive,
      "--provenance=mode=min", "--build-arg", "APP_ENV=dev", "--build-arg", "APP_BUILD_PROFILE=review",
      "--build-arg", "APP_ORIGIN=" + origin, "--build-arg", "APP_SOURCE_REVISION=" + receipt.provenance.baseCommit, context]);
  } finally { execute("buildx", ["rm", builder]); }
  const bytes = fs.readFileSync(archive);
  inspect(bytes, policy, receipt.provenance.baseCommit);
  const object = await io.createObject(policy.buckets.candidates, `${build.id}/candidate.tar`, bytes);
  return { schemaVersion: 1, sourceBuildId: build.id, sourceCommit: receipt.provenance.baseCommit, contextDigest: receipt.contextDigest, ...object };
}
