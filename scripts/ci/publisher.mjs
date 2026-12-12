import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { repository, publicationGate, evaluateVulnerabilities, verifyObject } from "./gates.mjs";
import { resolvedCommit, verifyRuntime } from "./runtime-policy.mjs";

export async function publishCandidate({ build, control, policy, io, work, inspect, scan }) {
  const sourceId = build.substitutions?._SOURCE_BUILD_ID;
  assert.match(sourceId ?? "", /^[A-Za-z0-9-]+$/);
  const generation = build.substitutions?._CANDIDATE_GENERATION, hash = build.substitutions?._CANDIDATE_SHA256;
  assert.match(generation ?? "", /^[1-9][0-9]*$/); assert.match(hash ?? "", /^[a-f0-9]{64}$/);
  const source = await io.build(sourceId);
  const sourceControl = verifyRuntime(source, await io.trigger(source.buildTriggerId), "source", policy, { finished: true });
  assert.equal(sourceControl.controlImage, control.controlImage, "Source used a different control revision");
  const commit = resolvedCommit(source);
  assert.equal(source.sourceProvenance?.resolvedConnectedRepository?.repository, policy.repositoryResource);
  const ref = { name: `${sourceId}/candidate.tar`, generation, sha256: hash };
  const candidate = await io.readObject(policy.buckets.candidates, ref.name, generation);
  verifyObject(candidate.bytes, candidate.metadata, ref, policy.buckets.candidates);
  const image = inspect(candidate.bytes, policy, commit);
  const archive = path.join(work, "candidate.tar");
  fs.writeFileSync(archive, candidate.bytes, { flag: "wx", mode: 0o600 });
  // Only the fixed verified scanner; never docker load/run or candidate code.
  const scanned = await scan({ archive, image, work, policy });
  image.controls.scanner = "PASS";
  publicationGate({ controls: image.controls, scanner: scanned.scanner, report: scanned.report });
  const imageRef = repository + "@" + image.manifestDigest;
  const result = evaluateVulnerabilities(scanned.report, imageRef, { schemaVersion: 1, exceptions: [] });
  const tag = `dev-review-${commit}-${build.id}`;
  await io.publish(image, tag);
  const report = await io.createObject(policy.buckets.evidence, `${build.id}/scan.json`, scanned.bytes, "application/json");
  const receipt = { schemaVersion: 1, image: imageRef, indexDigest: image.indexDigest, manifestDigest: image.manifestDigest,
    configDigest: image.configDigest, artifactId: image.artifactId, contextDigest: image.contextDigest,
    sourceBuildId: sourceId, publisherBuildId: build.id, candidate: ref, sourceCommit: commit,
    controlCommit: control.controlCommit, controlImage: control.controlImage, controls: image.controls,
    scanner: scanned.scanner, scannedAt: new Date().toISOString(), report, tag,
    vulnerabilityPolicy: result.promotable ? "PASS" : "PROMOTION_BLOCKED" };
  const bytes = Buffer.from(JSON.stringify(receipt, null, 2) + "\n");
  const reference = await io.createObject(policy.buckets.evidence, `${build.id}/receipt.json`, bytes, "application/json");
  return { ...reference, image: imageRef, vulnerabilityPolicy: receipt.vulnerabilityPolicy };
}
