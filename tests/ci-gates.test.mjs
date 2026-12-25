// Synthetic policy fixtures only: these are NOT real tool pins or cloud proof.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { sha256, repository, buildConfigHash, requireToolPins, requireTrust, publicationGate, promotionGate } from "../scripts/ci/gates.mjs";

const now = Date.parse("2026-12-12T15:00:00Z");
const stamp = "2026-12-12T14:00:00Z";
const h = "a".repeat(64);
function fixture(vulnerable = false) {
  const tools = { status: "VERIFIED", verificationEvidence: { sha256: h } };
  for (const n of ["controlImage", "trivy", "sourceImage"]) tools[n] = { reference: `example.invalid/${n}@sha256:${h}`, version: "test-only", provenanceSha256: h };
  const trust = { schemaVersion: 1, project: "estrada-engineering-dev", region: "us-east1", controlCommit: "b".repeat(40), candidatesBucket: "estrada-test-candidates", evidenceBucket: "estrada-test-evidence", maxDbAgeHours: 24, maxEvidenceAgeHours: 24 };
  const builds = {};
  for (const n of ["source", "publisher"]) {
    trust[n + "Trigger"] = `projects/estrada-engineering-dev/locations/us-east1/triggers/test-${n}`;
    trust[n + "ServiceAccount"] = `projects/estrada-engineering-dev/serviceAccounts/test-${n}@estrada-engineering-dev.iam.gserviceaccount.com`;
    builds[n] = { id: n, projectId: trust.project, status: "SUCCESS", serviceAccount: trust[n + "ServiceAccount"], buildTriggerId: `test-${n}`, finishTime: stamp,
      steps: [{ name: tools.controlImage.reference, args: [n] }], options: { logging: "CLOUD_LOGGING_ONLY" }, timeout: "600s", sourceProvenance: { resolvedRepoSource: { commitSha: "c".repeat(40) } } };
    trust[n + "ConfigSha256"] = buildConfigHash(builds[n]);
  }
  const configBytes = Buffer.from(JSON.stringify({ os: "linux", architecture: "amd64" }));
  const configDigest = "sha256:" + sha256(configBytes);
  const manifestBytes = Buffer.from(JSON.stringify({ config: { digest: configDigest } }));
  const manifestDigest = "sha256:" + sha256(manifestBytes);
  const indexBytes = Buffer.from(JSON.stringify({ manifests: [{ digest: manifestDigest, platform: { os: "linux", architecture: "amd64" } }] }));
  builds.publisher.substitutions = { _SOURCE_BUILD_ID: "source", _CANDIDATE_GENERATION: "8", _CANDIDATE_SHA256: h };
  const report = { SchemaVersion: 2, ArtifactType: "container_image", Metadata: { ImageID: configDigest }, Results: [
    { Class: "os-pkgs", Packages: [{ Name: "libc6" }], Vulnerabilities: vulnerable ? [{ VulnerabilityID: "CVE-TEST-1", PkgName: "libc6", InstalledVersion: "test", Severity: "HIGH" }] : [] },
    { Class: "lang-pkgs", Packages: [{ Name: "next" }] },
  ] };
  const reportBytes = Buffer.from(JSON.stringify(report));
  const ref = { name: "publisher/report.json", generation: "9", sha256: sha256(reportBytes) };
  const receipt = { schemaVersion: 1, image: repository + "@" + manifestDigest, manifestDigest, configDigest, indexDigest: "sha256:" + sha256(indexBytes), candidate: { generation: "8", sha256: h }, sourceBuildId: "source", publisherBuildId: "publisher", sourceCommit: "c".repeat(40), controlCommit: trust.controlCommit, controlImage: tools.controlImage.reference,
    scanner: { status: "COMPLETE", version: tools.trivy.version, imageDigest: "sha256:" + h, dbDigest: "sha256:" + h, dbSchema: 2, dbUpdatedAt: stamp }, scannedAt: stamp,
    controls: Object.fromEntries(["integrity", "source", "configuration", "authorizedContent", "secrets", "layers", "scanner"].map(n => [n, "PASS"])), report: ref };
  const receiptBytes = Buffer.from(JSON.stringify(receipt));
  const receiptRef = { name: "publisher/receipt.json", generation: "10", sha256: sha256(receiptBytes) };
  const metadata = (r, bytes) => ({ bucket: trust.evidenceBucket, ...r, size: bytes.length });
  return { tools, trust, report, receipt, exceptions: { schemaVersion: 1, exceptions: [] }, bundle: { receiptBytes, receiptMetadata: metadata(receiptRef, receiptBytes), receiptRef, reportBytes, reportMetadata: metadata(ref, reportBytes), sourceBuild: builds.source, publisherBuild: builds.publisher, indexBytes, manifestBytes, configBytes } };
}
const promote = f => promotionGate(f.bundle, f.trust, f.tools, f.exceptions, { now });
function changeReceipt(f, edit) {
  edit(f.receipt);
  f.bundle.receiptBytes = Buffer.from(JSON.stringify(f.receipt));
  f.bundle.receiptRef.sha256 = sha256(f.bundle.receiptBytes);
  f.bundle.receiptMetadata.size = f.bundle.receiptBytes.length;
}

test("clean authenticated fixture passes exact-digest promotion", () => assert.equal(promote(fixture()).promotable, true));
test("vulnerability-only permits publication but blocks promotion", () => {
  const f = fixture(true);
  assert.equal(publicationGate({ controls: f.receipt.controls, scanner: f.receipt.scanner, report: f.report }, { now }).publicationAllowed, true);
  assert.throws(() => promote(f), /vulnerability policy/);
});
for (const field of ["integrity", "source", "configuration", "authorizedContent", "secrets", "layers", "scanner"]) {
  test(`publication cannot ignore ${field}`, () => {
    const f = fixture(); f.receipt.controls[field] = "FAIL";
    assert.throws(() => publicationGate({ controls: f.receipt.controls, scanner: f.receipt.scanner, report: f.report }, { now }));
  });
}
test("empty report is not successful scan", () => {
  const f = fixture(); f.report.Results = [];
  assert.throws(() => publicationGate({ ...f.receipt, report: f.report }, { now }));
});
for (const [name, mutate] of [
  ["substituted generation", f => f.bundle.receiptMetadata.generation = "11"],
  ["substituted report bytes", f => f.bundle.reportBytes = Buffer.from("{}")],
  ["wrong evidence bucket", f => f.bundle.reportMetadata.bucket = f.trust.candidatesBucket],
  ["wrong publisher identity", f => f.bundle.publisherBuild.serviceAccount = f.trust.sourceServiceAccount],
  ["wrong publisher trigger", f => f.bundle.publisherBuild.buildTriggerId = "other"],
  ["unapproved actual config", f => f.bundle.publisherBuild.steps[0].args = ["arbitrary"]],
  ["unfinished build", f => f.bundle.publisherBuild.status = "WORKING"],
  ["wrong source revision", f => f.bundle.sourceBuild.sourceProvenance.resolvedRepoSource.commitSha = "d".repeat(40)],
  ["wrong manifest", f => f.bundle.manifestBytes = Buffer.from("{}")],
  ["wrong index", f => f.bundle.indexBytes = Buffer.from("{}")],
  ["candidate generation substitution", f => f.bundle.publisherBuild.substitutions._CANDIDATE_GENERATION = "99"],
  ["candidate hash substitution", f => f.bundle.publisherBuild.substitutions._CANDIDATE_SHA256 = "f".repeat(64)],
  ["wrong config", f => f.bundle.configBytes = Buffer.from("{}")],
  ["wrong control commit", f => changeReceipt(f, r => r.controlCommit = "e".repeat(40))],
  ["expired DB", f => changeReceipt(f, r => r.scanner.dbUpdatedAt = "2026-12-01T00:00:00Z")],
  ["future scan", f => changeReceipt(f, r => r.scannedAt = "2027-01-01T00:00:00Z")],
  ["incomplete scan", f => changeReceipt(f, r => r.scanner.status = "INCOMPLETE")],
  ["arbitrary tag image", f => changeReceipt(f, r => r.image = repository + ":latest")],
]) test(`promotion rejects ${name}`, () => { const f = fixture(); mutate(f); assert.throws(() => promote(f)); });

test("exceptions bind exact image/package/version and expire", () => {
  const f = fixture(true);
  const exception = { image: f.receipt.image, environment: "dev", cve: "CVE-TEST-1", package: "libc6", version: "test", approvedBy: "test-owner", decisionReference: "test-only", justification: "fixture", kind: "risk-acceptance", approvedAt: stamp, expiresAt: "2026-12-13T00:00:00Z" };
  f.exceptions.exceptions = [exception]; assert.equal(promote(f).accepted.length, 1);
  exception.image = repository + "@sha256:" + h; assert.throws(() => promote(f));
  exception.image = f.receipt.image; exception.expiresAt = stamp; assert.throws(() => promote(f));
});
test("binary scanner identity never reuses an archive hash as an OCI digest", () => {
  const f = fixture();
  f.tools.trivy = { kind: "binary", version: "test-only", binarySha256: h, assetSha256: "d".repeat(64), provenanceSha256: h };
  changeReceipt(f, r => { r.scanner.kind = "binary"; r.scanner.binarySha256 = h; delete r.scanner.imageDigest; });
  assert.equal(promote(f).promotable, true);
  changeReceipt(f, r => r.scanner.binarySha256 = f.tools.trivy.assetSha256);
  assert.throws(() => promote(f));
});
test("promotion authenticates nested OCI index bytes", () => {
  const f = fixture(), inner = f.bundle.indexBytes, digest = "sha256:" + sha256(inner);
  f.bundle.indexChildren = { [digest]: inner };
  f.bundle.indexBytes = Buffer.from(JSON.stringify({ manifests: [{ mediaType: "application/vnd.oci.image.index.v1+json", digest }] }));
  changeReceipt(f, r => r.indexDigest = "sha256:" + sha256(f.bundle.indexBytes));
  assert.equal(promote(f).promotable, true);
  f.bundle.indexChildren[digest] = Buffer.from("{}"); assert.throws(() => promote(f));
});
test("unresolved real tool pins and trust fail closed", () => {
  assert.throws(() => requireToolPins(JSON.parse(fs.readFileSync(new URL("../security/ci-tools.json", import.meta.url)))));
  assert.throws(() => requireTrust(JSON.parse(fs.readFileSync(new URL("../security/ci-trust.json", import.meta.url)))));
});
test("runtime contract exits before any network/build while blocked", () => {
  const r = spawnSync(process.execPath, ["scripts/ci/run.mjs", "publisher"], { encoding: "utf8" });
  assert.equal(r.status, 1); assert.match(r.stderr, /CI execution blocked/);
});
test("JSON YAML specs are mapped directly to inline Terraform fields", () => {
  const root = new URL("../", import.meta.url);
  const hcl = fs.readFileSync(new URL("infra/bootstrap/dev/cloud-build-triggers.tf", root), "utf8");
  const config = fs.readFileSync(new URL("infra/bootstrap/dev/cloud-build.tf", root), "utf8");
  for (const field of ["id", "entrypoint", "args", "env"]) assert.match(hcl, new RegExp(`= step.value.${field}\\b`));
  assert.match(hcl, /name\s*= try\(local.ci_tools.controlImage.reference/);
  assert.ok(!hcl.includes('_CONTROL_IMAGE ='), "Image must not be an overridable substitution");
  for (const f of ["cloudbuild.dev.yaml", "cloudbuild.publish.yaml"]) {
    const spec = JSON.parse(fs.readFileSync(new URL(f, root)));
    assert.ok(config.includes(f)); assert.equal(spec.steps.length, 1);
    assert.equal(spec.steps[0].name, "CONTROL_IMAGE_BOUND_BY_TERRAFORM");
    assert.equal(spec.steps[0].args[0], "/opt/estrada-ci/scripts/ci/run.mjs");
  }
  assert.match(hcl, /disabled\s*= true/);
});
test("manual versioned release pins the owner-approved DEV artifact and risk scope", () => {
  const release = JSON.parse(fs.readFileSync(new URL("../release/dev.json", import.meta.url)));
  const tfvars = JSON.parse(fs.readFileSync(new URL("../infra/environments/dev/release.auto.tfvars.json", import.meta.url)));
  assert.equal(release.kind, "existing-approved"); assert.equal(release.image, tfvars.image);
  assert.ok(release.image.endsWith("@sha256:949b59e0083b6c24fb0e61e5c703e91937a820fcfd94f0cd8de2721632743b0b"));
  const hcl = fs.readFileSync(new URL("../infra/environments/dev/release.tf", import.meta.url), "utf8");
  assert.ok(hcl.includes(`existing_image = "${release.image}"`));
  assert.equal(release.expiresAt, "2027-02-15T00:00:00-06:00");
  assert.ok(release.image.endsWith("@" + release.riskAcceptance.manifestDigest));
  assert.equal(release.riskAcceptance.environment, "dev");
  assert.equal(release.riskAcceptance.profile, "review");
  assert.equal(release.riskAcceptance.reevaluateBeforeCloudIntake, true);
  assert.equal(release.riskAcceptance.allowProduction, false);

  // Constants of the current owner acceptance (2026-12-25, manifest 949b59e0...). Like the web
  // manifest pin above, they are updated on every approved rotation, never to make a test pass.
  const risk = release.riskAcceptance;
  assert.equal(risk.cves.length, 29);
  assert.equal(new Set(risk.cves).size, risk.cves.length, "Duplicated CVE in the acceptance");
  // CVE-2023-45853 (zlib/MiniZip) is listed in cves and also recorded as a false positive.
  for (const id of ["CVE-2026-146838", "CVE-2023-45853"]) assert.ok(risk.cves.includes(id), id);
  assert.deepEqual(risk.falsePositives, ["CVE-2023-45853"]);
  assert.equal(risk.scannerDatabase, "2026-12-25T13:08:08.418420035Z");
  // CVE-2026-137201 (semver) was remediated in 7530e38: no longer accepted, recorded as remediated.
  assert.ok(!risk.cves.includes("CVE-2026-137201"), "Remediated CVE-2026-137201 must not be accepted");
  assert.deepEqual(risk.remediatedCves, ["CVE-2026-124851", "CVE-2026-150246", "CVE-2026-137201"]);
  for (const id of risk.remediatedCves) assert.ok(!risk.cves.includes(id), `${id} is both accepted and remediated`);
  assert.ok(release.decisionReference.includes("CVE-2026-137201"));
  assert.ok(release.decisionReference.includes("semver 6.3.2 in commit 7530e38"));
  assert.ok(release.decisionReference.includes(risk.manifestDigest));
  assert.ok(release.decisionReference.includes(risk.scannerDatabase));
  assert.deepEqual(release.supersedes, {
    manifestDigest: "sha256:16b01ec86995c69051786120f3bad58776498d279c74ab40feb1e2bfe70a0684",
    releaseCommit: "641cfe4",
    expiresAt: release.expiresAt,
  });
  assert.notEqual(release.supersedes.manifestDigest, risk.manifestDigest);

  // The notification Job keeps its approved image: same digest in the record and in its HCL.
  const job = release.contactNotificationJob;
  assert.ok(job.image.endsWith("@sha256:32d9c13f5ff63321ef75bf32a603c18890eb8ac1d6a8b28061e9ce5646518cd0"));
  assert.equal(job.sourceRevision, "c02dc7d96cc661ac59d3b705314710d61c6a914d");
  const jobHcl = fs.readFileSync(new URL("../infra/environments/dev/contact-notification-job.tf", import.meta.url), "utf8");
  const jobImages = [...jobHcl.matchAll(/^\s*image\s*=\s*"([^"]+)"/gm)].map(match => match[1]);
  assert.deepEqual(jobImages, [job.image]);
});
