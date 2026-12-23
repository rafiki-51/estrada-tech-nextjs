// Bootstrap is LOCAL and owner-controlled. Never invoke from application CI.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { commonFiles, safeFile } from "../container-context.mjs";
import { candidates } from "../inspect-artifact.mjs";
import { sha256 } from "./gates.mjs";
import { stageImageInputs, inventoryContext } from "./image-context.mjs";

export function validateDependencies(record, assetsRoot) {
  assert.equal(record.status, "VERIFIED", "Independent signature/provenance verification still required");
  assert.match(record.approvedImageInputs?.sha256 ?? "", /^[a-f0-9]{64}$/);
  assert.match(record.buildkitImage?.reference ?? "", /^us-east1-docker\.pkg\.dev\/estrada-engineering-dev\/estrada-engineering\/ci-buildkit@sha256:[a-f0-9]{64}$/);
  assert.match(record.buildkitImage?.provenanceSha256 ?? "", /^[a-f0-9]{64}$/);
  const assets = {};
  for (const name of ["trivy", "docker", "buildx"]) {
    const pin = record.binaries?.[name];
    assert.match(pin?.version ?? "", /^[0-9]+\.[0-9]+\.[0-9]+$/);
    assert.match(pin?.sha256 ?? "", /^[a-f0-9]{64}$/);
    assert.match(pin?.provenanceSha256 ?? "", /^[a-f0-9]{64}$/);
    const bytes = fs.readFileSync(safeFile(assetsRoot, name));
    assert.equal(sha256(bytes), pin.sha256, "Verified executable bytes changed"); assets[name] = bytes;
  }
  return assets;
}

export function prepareControl({ root, record, assetsRoot, configuration }) {
  const git = args => { const r = spawnSync("git", args, { cwd: root, encoding: "utf8" }); assert.equal(r.status, 0); return r.stdout.trim(); };
  // Use committed blob bytes, not Windows CRLF working-tree transformations.
  const blob = relative => {
    safeFile(root, relative);
    const r = spawnSync("git", ["show", "HEAD:" + relative], { cwd: root, maxBuffer: 32 * 1024 ** 2 });
    assert.equal(r.status, 0); return r.stdout;
  };
  assert.equal(git(["status", "--porcelain", "--untracked-files=all"]), "", "Control bootstrap requires a reviewed clean commit");
  const commit = git(["rev-parse", "HEAD"]); assert.match(commit, /^[a-f0-9]{40}$/);
  assert.equal(configuration.approvedControlCommit, commit, "Owner must approve the exact clean control commit");
  assert.ok(configuration.decisionReference, "Missing owner control-code review decision");
  validateDependencies(record, assetsRoot);
  const inputBytes = blob("security/control-inputs.json");
  assert.equal(sha256(inputBytes), record.approvedImageInputs.sha256);
  const inputs = JSON.parse(inputBytes);
  const lockBytes = blob("security/control-packages.lock.json");
  assert.match(configuration.repositoryResource ?? "", /^projects\/estrada-engineering-dev\/locations\/us-east1\/connections\/[^/]+\/repositories\/[^/]+$/);
  for (const b of Object.values(configuration.buckets ?? {})) assert.match(b, /^estrada-[a-z0-9-]+$/);
  assert.ok(configuration.buckets?.candidates && configuration.buckets?.evidence && configuration.buckets.candidates !== configuration.buckets.evidence);
  const policy = JSON.parse(blob("scripts/ci/runtime-policy.json"));
  Object.assign(policy, { status: "VERIFIED_DEPENDENCIES", controlCommit: commit,
    repositoryResource: configuration.repositoryResource, buckets: configuration.buckets,
    binaries: record.binaries, buildkitImage: record.buildkitImage.reference,
    specs: { source: JSON.parse(blob("cloudbuild.dev.yaml")), publisher: JSON.parse(blob("cloudbuild.publish.yaml")) },
    sourceBaseline: Object.fromEntries(commonFiles.filter(p => !p.startsWith("public/") && !p.startsWith("src/") || ["src/content/project-candidates.ts", "src/content/project-publication.mjs", "src/lib/app-config.ts", "src/lib/projects.ts", "src/lib/project-filter.ts", "src/lib/site-metadata.ts", "src/lib/contact/availability.ts", "src/app/robots.ts", "src/app/sitemap.ts"].includes(p)).map(p => [p, sha256(blob(p))])),
    runtimeScripts: Object.fromEntries(["scripts/container-entrypoint.mjs", "scripts/app-config.mjs", "scripts/artifact-validation.mjs"].map(p => [p, sha256(blob(p))])),
    projectRoutes: candidates().map(p => "/projects/" + p.slug),
    packages: Object.fromEntries(Object.entries(JSON.parse(blob("package.json")).dependencies).filter(([p]) => ["next", "react", "react-dom", "sharp"].includes(p))),
    debian: Object.fromEntries([...blob("Dockerfile").toString().matchAll(/\b([a-z][a-z0-9-]+)=([0-9][a-zA-Z0-9:.+~-]*)/g)].filter(m => m[1] !== "id").map(m => [m[1], m[2]])) });
  assert.equal(policy.projectRoutes.length, 9); assert.ok(Object.keys(policy.debian).length >= 10);
  for (const [kind, spec] of Object.entries(policy.specs)) {
    assert.deepEqual(Object.keys(spec).sort(), ["options", "steps", "timeout"]);
    assert.deepEqual(Object.keys(spec.options), ["logging"]);
    assert.deepEqual(Object.keys(spec.steps[0]).sort(), ["args", "entrypoint", "env", "id", "name"]);
    assert.equal(spec.steps.length, 1); assert.equal(spec.options.logging, "CLOUD_LOGGING_ONLY");
    assert.equal(spec.steps[0].name, "CONTROL_IMAGE_BOUND_BY_TERRAFORM");
    assert.equal(spec.steps[0].entrypoint, "/usr/local/bin/node");
    assert.deepEqual(spec.steps[0].args, ["/opt/estrada-ci/scripts/ci/run.mjs", kind]);
    assert.deepEqual(spec.steps[0].env, ["EE_BUILD_ID=$BUILD_ID"]);
  }
  const base = path.join(root, ".container-context"); fs.mkdirSync(base, { recursive: true });
  assert.ok(!fs.lstatSync(base).isSymbolicLink());
  const out = fs.mkdtempSync(path.join(base, "control-"));
  const { inputReceipt } = stageImageInputs({ context: out, assetsRoot, profile: "control", inputs, tools: record, lockBytes });
  const copy = (relative, bytes) => { const target = path.join(out, relative); fs.mkdirSync(path.dirname(target), { recursive: true }); fs.writeFileSync(target, bytes, { flag: "wx" }); };
  const sources = ["scripts/container-context.mjs", "scripts/artifact-validation.mjs", "scripts/app-config.mjs",
    ...["archive", "cloud-io", "gates", "publisher", "run", "runtime-policy", "scanner", "source"].map(n => "scripts/ci/" + n + ".mjs")];
  for (const p of sources) copy(p, blob(p));
  copy("scripts/ci/runtime-policy.json", Buffer.from(JSON.stringify(policy, null, 2)));
  copy("Dockerfile", blob("scripts/ci/control.Dockerfile"));
  copy("inputs.json", Buffer.from(JSON.stringify({ ...inputReceipt, provenance: { classification: "APPROVED_CLEAN_COMMIT", commit } }, null, 2)));
  copy(".dockerignore", Buffer.from("**\n!Dockerfile\n!rootfs.tar.gz\n!packages/\n!packages/**\n!inputs.json\n!scripts/\n!scripts/**\n!assets/\n!assets/**\n"));
  copy("bootstrap.json", Buffer.from(JSON.stringify({ schemaVersion: 1, commit, rootfsSha256: inputs.rootfs.sha256,
    policySha256: sha256(JSON.stringify(policy, null, 2)), verificationSha256: sha256(JSON.stringify(record)), id: randomUUID() }, null, 2)));
  assert.equal(git(["status", "--porcelain", "--untracked-files=all"]), "", "Source changed during control preparation");
  const inventory = inventoryContext(out, { classification: "APPROVED_CLEAN_COMMIT", commit });
  return { context: out, controlCommit: commit, rootfsSha256: inputs.rootfs.sha256, inventorySha256: inventory.filesSha256 };
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    assert.equal(process.argv.length, 5, "Usage: prepare-control.mjs verified-dependencies.json assets-directory actual-ci-config.json");
    console.log(JSON.stringify(prepareControl({ root: process.cwd(), record: JSON.parse(fs.readFileSync(process.argv[2])), assetsRoot: path.resolve(process.argv[3]), configuration: JSON.parse(fs.readFileSync(process.argv[4])) })));
  } catch (e) { console.error(`Control bootstrap blocked: ${e.message}`); process.exitCode = 1; }
}
