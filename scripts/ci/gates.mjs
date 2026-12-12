// Pure policy code. API responses/bytes must come from the trusted transport,
// never from paths or reports supplied as executable code by a candidate.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";

export const repository = "us-east1-docker.pkg.dev/estrada-engineering-dev/estrada-engineering/estrada-engineering";
export const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
const digest = value => typeof value === "string" && /^sha256:[a-f0-9]{64}$/.test(value);
const hex = value => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
const required = ["integrity", "source", "configuration", "authorizedContent", "secrets", "layers", "scanner"];

export function requireToolPins(tools) {
  assert.equal(tools.status, "VERIFIED", "Privileged tools not independently verified");
  for (const name of ["controlImage", "sourceImage"]) {
    assert.match(tools[name]?.reference ?? "", /@sha256:[a-f0-9]{64}$/);
    assert.ok(hex(tools[name]?.provenanceSha256), "Missing provenance evidence");
    assert.ok(tools[name]?.version, "Missing exact version");
  }
  assert.ok(tools.trivy?.version && hex(tools.trivy?.provenanceSha256));
  if (tools.trivy.kind === "binary") assert.ok(hex(tools.trivy.binarySha256) && hex(tools.trivy.assetSha256));
  else assert.match(tools.trivy.reference ?? "", /@sha256:[a-f0-9]{64}$/);
  assert.ok(hex(tools.verificationEvidence?.sha256), "Missing verification record");
}

export function requireTrust(trust) {
  assert.equal(trust.schemaVersion, 1);
  assert.equal(trust.project, "estrada-engineering-dev");
  assert.equal(trust.region, "us-east1");
  for (const name of ["sourceTrigger", "publisherTrigger"]) {
    assert.match(trust[name] ?? "", /^projects\/estrada-engineering-dev\/locations\/us-east1\/triggers\/[a-zA-Z0-9-]+$/);
  }
  for (const name of ["candidatesBucket", "evidenceBucket"]) assert.match(trust[name] ?? "", /^estrada-[a-z0-9-]+$/);
  assert.notEqual(trust.candidatesBucket, trust.evidenceBucket);
  assert.ok(hex(trust.sourceConfigSha256) && hex(trust.publisherConfigSha256), "Missing approved inline configuration hashes");
  assert.match(trust.controlCommit ?? "", /^[a-f0-9]{40}$/, "Missing control commit");
  for (const n of ["maxDbAgeHours", "maxEvidenceAgeHours"]) assert.ok(Number.isFinite(trust[n]) && trust[n] > 0 && trust[n] <= 24);
}

// The entire actual step/options configuration is bound, not just a user label.
export function buildConfigHash(build) {
  // Ignore only documented execution results, never executable configuration.
  // BUILD_ID changes every run; canonicalize its one reserved env binding.
  const steps = build.steps?.map(step => Object.fromEntries(Object.keys(step).sort()
    .filter(k => !["status", "timing", "pullTiming", "exitCode"].includes(k))
    .map(k => [k, k === "env" ? step.env.map(e => e === `EE_BUILD_ID=${build.id}` ? "EE_BUILD_ID=$BUILD_ID" : e) : step[k]])));
  const canonical = value => Array.isArray(value) ? value.map(canonical) : value && typeof value === "object"
    ? Object.fromEntries(Object.keys(value).sort().map(k => [k, canonical(value[k])])) : value;
  return sha256(JSON.stringify(canonical({ steps, options: build.options, timeout: build.timeout, serviceAccount: build.serviceAccount })));
}
export function verifyBuild(build, kind, trust, expectedId) {
  assert.equal(build.id, expectedId);
  assert.equal(build.projectId, trust.project);
  assert.equal(build.status, "SUCCESS");
  assert.equal(build.serviceAccount, trust[`${kind}ServiceAccount`]);
  assert.equal(build.buildTriggerId, trust[`${kind}Trigger`].split("/").at(-1));
  assert.equal(buildConfigHash(build), trust[`${kind}ConfigSha256`], "Unapproved actual build configuration");
  assert.ok(Date.parse(build.finishTime), "Build not finished");
}

export function verifyObject(bytes, metadata, expected, bucket) {
  assert.equal(metadata.bucket, bucket);
  assert.equal(metadata.name, expected.name);
  assert.match(String(expected.generation), /^[1-9][0-9]*$/);
  assert.equal(String(metadata.generation), String(expected.generation), "Object generation substituted");
  assert.ok(hex(expected.sha256));
  assert.equal(sha256(bytes), expected.sha256, "Evidence bytes substituted");
  assert.equal(Number(metadata.size), bytes.length);
}

function fresh(timestamp, now, hours) {
  const value = Date.parse(timestamp);
  assert.ok(Number.isFinite(value) && value <= now && now - value <= hours * 3600_000, "Evidence/DB expired or future-dated");
}

export function verifyScan(report, scanner, now, maxHours) {
  assert.equal(scanner.status, "COMPLETE");
  assert.ok(scanner.version && (scanner.kind === "binary" ? hex(scanner.binarySha256) : digest(scanner.imageDigest)));
  assert.ok(digest(scanner.dbDigest) && Number.isInteger(scanner.dbSchema) && scanner.dbSchema > 0);
  fresh(scanner.dbUpdatedAt, now, maxHours);
  assert.equal(report.SchemaVersion, 2);
  assert.equal(report.ArtifactType, "container_image");
  assert.ok(Array.isArray(report.Results) && report.Results.length > 0, "Empty scan is not a clean scan");
  for (const kind of ["os-pkgs", "lang-pkgs"]) {
    assert.ok(report.Results.some(r => r.Class === kind && Array.isArray(r.Packages) && r.Packages.length > 0), "Incomplete OS/npm package inventory");
  }
  for (const r of report.Results) {
    assert.ok(r.Vulnerabilities === undefined || Array.isArray(r.Vulnerabilities));
    for (const v of r.Vulnerabilities ?? []) {
      assert.ok(v.VulnerabilityID && v.PkgName && v.InstalledVersion && v.Severity);
      assert.ok(["UNKNOWN", "LOW", "MEDIUM", "HIGH", "CRITICAL"].includes(v.Severity));
    }
    assert.equal((r.Secrets ?? []).length, 0, "Secrets detected; do not print secret values");
  }
}

export function publicationGate({ controls, scanner, report }, { now = Date.now(), maxDbAgeHours = 24 } = {}) {
  for (const name of required) assert.equal(controls?.[name], "PASS", `Publication blocked: ${name}`);
  verifyScan(report, scanner, now, maxDbAgeHours);
  return { publicationAllowed: true }; // Deliberately independent of CVE threshold.
}

export function evaluateVulnerabilities(report, image, exceptions, now = Date.now()) {
  assert.equal(exceptions.schemaVersion, 1);
  assert.ok(Array.isArray(exceptions.exceptions));
  const blocked = [];
  const accepted = [];
  for (const result of report.Results) for (const v of result.Vulnerabilities ?? []) {
    if (!["HIGH", "CRITICAL", "UNKNOWN"].includes(v.Severity)) continue;
    const match = exceptions.exceptions.find(e => e.image === image && e.environment === "dev" &&
      e.cve === v.VulnerabilityID && e.package === v.PkgName && e.version === v.InstalledVersion &&
      e.approvedBy && e.decisionReference && e.justification &&
      ["risk-acceptance", "false-positive"].includes(e.kind) &&
      Date.parse(e.approvedAt) <= now && Date.parse(e.expiresAt) > now);
    const finding = { cve: v.VulnerabilityID, package: v.PkgName, version: v.InstalledVersion, severity: v.Severity };
    if (match) accepted.push({ ...finding, expiresAt: match.expiresAt });
    else blocked.push(finding);
  }
  return { promotable: blocked.length === 0, blocked, accepted };
}

// This evaluates already-authenticated REST observations. It does not magically
// authenticate JSON supplied on disk. The online verifier below obtains them.
export function promotionGate(bundle, trust, tools, exceptions, { now = Date.now() } = {}) {
  requireTrust(trust);
  requireToolPins(tools);
  const r = JSON.parse(bundle.receiptBytes);
  assert.equal(r.schemaVersion, 1);
  assert.ok(r.image.startsWith(repository + "@sha256:"));
  assert.ok(digest(r.manifestDigest) && digest(r.configDigest) && digest(r.indexDigest));
  assert.equal(r.image, repository + "@" + r.manifestDigest);
  verifyObject(bundle.receiptBytes, bundle.receiptMetadata, bundle.receiptRef, trust.evidenceBucket);
  verifyObject(bundle.reportBytes, bundle.reportMetadata, r.report, trust.evidenceBucket);
  verifyBuild(bundle.sourceBuild, "source", trust, r.sourceBuildId);
  verifyBuild(bundle.publisherBuild, "publisher", trust, r.publisherBuildId);
  for (const build of [bundle.sourceBuild, bundle.publisherBuild]) {
    assert.equal(build.steps.length, 1, "Unexpected executable steps");
    assert.equal(build.steps[0].name, tools.controlImage.reference, "Build did not use the pinned control image");
  }
  const inputs = bundle.publisherBuild.substitutions;
  assert.equal(inputs?._SOURCE_BUILD_ID, r.sourceBuildId);
  assert.match(String(r.candidate?.generation), /^[1-9][0-9]*$/);
  assert.ok(hex(r.candidate?.sha256));
  assert.equal(inputs?._CANDIDATE_GENERATION, String(r.candidate.generation));
  assert.equal(inputs?._CANDIDATE_SHA256, r.candidate.sha256);
  assert.equal(r.controlCommit, trust.controlCommit);
  assert.equal(r.sourceCommit, bundle.sourceBuild.sourceProvenance?.resolvedConnectedRepository?.revision ?? bundle.sourceBuild.sourceProvenance?.resolvedRepoSource?.commitSha);
  assert.match(r.sourceCommit, /^[a-f0-9]{40}$/);
  assert.equal(r.controlImage, tools.controlImage.reference);
  if (tools.trivy.kind === "binary") assert.equal(r.scanner.binarySha256, tools.trivy.binarySha256);
  else assert.equal(r.scanner.imageDigest, tools.trivy.reference.split("@")[1]);
  assert.equal(r.scanner.version, tools.trivy.version);
  fresh(r.scannedAt, now, trust.maxEvidenceAgeHours);
  assert.equal(sha256(bundle.indexBytes), r.indexDigest.slice(7));
  const index = JSON.parse(bundle.indexBytes);
  let found = 0;
  const walk = (value, depth = 0) => {
    assert.ok(depth < 12 && Array.isArray(value.manifests));
    for (const d of value.manifests) {
      if (d.digest === r.manifestDigest) found++;
      else if (/image\.index|manifest\.list/.test(d.mediaType ?? "")) {
        const bytes = bundle.indexChildren?.[d.digest];
        assert.ok(bytes); assert.equal("sha256:" + sha256(bytes), d.digest);
        walk(JSON.parse(bytes), depth + 1);
      }
    }
  };
  walk(index); assert.equal(found, 1, "Index must reference the exact platform manifest once");
  assert.equal(sha256(bundle.manifestBytes), r.manifestDigest.slice(7));
  const manifest = JSON.parse(bundle.manifestBytes);
  assert.equal(manifest.config.digest, r.configDigest);
  assert.equal(sha256(bundle.configBytes), r.configDigest.slice(7));
  const config = JSON.parse(bundle.configBytes);
  assert.equal(config.os, "linux"); assert.equal(config.architecture, "amd64");
  const report = JSON.parse(bundle.reportBytes);
  assert.equal(report.Metadata?.ImageID, r.configDigest, "Scan targets another image configuration");
  publicationGate({ controls: r.controls, report, scanner: r.scanner }, { now, maxDbAgeHours: trust.maxDbAgeHours });
  const policy = evaluateVulnerabilities(report, r.image, exceptions, now);
  assert.ok(policy.promotable, "Promotion blocked by exact-artifact vulnerability policy");
  const deadlines = [now + trust.maxEvidenceAgeHours * 3600_000,
    Date.parse(r.scannedAt) + trust.maxEvidenceAgeHours * 3600_000,
    Date.parse(r.scanner.dbUpdatedAt) + trust.maxDbAgeHours * 3600_000,
    ...policy.accepted.map(e => Date.parse(e.expiresAt))];
  return { schemaVersion: 1, image: r.image, publicationAllowed: true, promotable: true,
    verifiedAt: new Date(now).toISOString(), expiresAt: new Date(Math.min(...deadlines)).toISOString(),
    receipt: bundle.receiptRef, publisherBuildId: r.publisherBuildId, sourceBuildId: r.sourceBuildId,
    controlCommit: trust.controlCommit, reportSha256: r.report.sha256, accepted: policy.accepted };
}
