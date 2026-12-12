// Synthetic hostile inputs and mocked transports; no cloud/tools/downloads.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { readTar, inspectOci } from "../scripts/ci/archive.mjs";
import { sha256 } from "../scripts/ci/gates.mjs";
import { cloudIo } from "../scripts/ci/cloud-io.mjs";
import { verifyRuntime } from "../scripts/ci/runtime-policy.mjs";
import { publishCandidate } from "../scripts/ci/publisher.mjs";
import { updateDatabase } from "../scripts/ci/scanner.mjs";
import { validateDependencies } from "../scripts/ci/prepare-control.mjs";
import { allowedFiles } from "../scripts/container-context.mjs";
import { buildCandidate, prepareSource } from "../scripts/ci/source.mjs";
import { checkAsset } from "../scripts/ci/check-tool-assets.mjs";

const h = "a".repeat(64), commit = "b".repeat(40);
const imageRef = "us-east1-docker.pkg.dev/estrada-engineering-dev/estrada-engineering/ci-control@sha256:" + h;
const account = n => `projects/estrada-engineering-dev/serviceAccounts/sa-${n === "source" ? "cloudbuild-ci" : "image-publisher"}-dev@estrada-engineering-dev.iam.gserviceaccount.com`;
const repo = "projects/estrada-engineering-dev/locations/us-east1/connections/test/repositories/test";
const origin = "https://estrada-engineering-dev-97813242603.us-east1.run.app";
function cleanup(dir) {
  const absolute = fs.realpathSync(dir), temp = fs.realpathSync(os.tmpdir());
  assert.ok(absolute.startsWith(temp + path.sep) && path.basename(absolute).startsWith("ee-"));
  assert.ok(!fs.lstatSync(dir).isSymbolicLink()); fs.rmSync(absolute, { recursive: true });
}
function tar(files) {
  const parts = [];
  for (const [name, input] of Object.entries(files)) {
    const entry = typeof input === "object" && !Buffer.isBuffer(input) ? input : { bytes: Buffer.from(input) };
    const body = entry.bytes ?? Buffer.alloc(0), hdr = Buffer.alloc(512);
    const oct = (value, pos, length) => hdr.write(value.toString(8).padStart(length - 1, "0") + "\0", pos, length, "ascii");
    hdr.write(name, 0, 100); oct(entry.mode ?? 0o444, 100, 8); oct(0, 108, 8); oct(0, 116, 8); oct(body.length, 124, 12);
    hdr.fill(32, 148, 156); hdr.write(entry.type ?? "0", 156); hdr.write("ustar\0", 257);
    oct([...hdr].reduce((a, b) => a + b, 0), 148, 8);
    parts.push(hdr, body, Buffer.alloc((512 - body.length % 512) % 512));
  }
  return Buffer.concat([...parts, Buffer.alloc(1024)]);
}
function oci({ extra = {}, corrupt = false } = {}) {
  const manifest = Buffer.from(JSON.stringify({ appEnv: "dev", profile: "review", origin, indexable: false, vercel: false, artifactId: h, revision: commit, provenance: { baseCommit: commit, contextDigest: h } }));
  const ready = Buffer.from(JSON.stringify({ artifactId: h, manifestHash: sha256(manifest), nextBuildId: "test-build" }));
  const layer = tar({ "app/.app-build/manifest.json": manifest, "app/.app-build/ready.json": ready, "app/.app-next/BUILD_ID": Buffer.from("test-build"),
    "app/.app-next/prerender-manifest.json": Buffer.from(JSON.stringify({ routes: { "/projects/test": {} } })),
    "app/node_modules/next/package.json": Buffer.from('{"version":"test"}'),
    "var/lib/dpkg/status": Buffer.from("Package: libc6\nVersion: test\n\n"),
    "etc/passwd": Buffer.from("node:x:1000:1000:node:/home/node:/bin/sh\n"), ...extra });
  const compressed = gzipSync(layer);
  const config = Buffer.from(JSON.stringify({ os: "linux", architecture: "amd64", config: { User: "node", Env: ["NODE_ENV=production", "NEXT_TELEMETRY_DISABLED=1"], Entrypoint: ["node", "scripts/container-entrypoint.mjs"] }, rootfs: { diff_ids: ["sha256:" + sha256(layer)] } }));
  const image = Buffer.from(JSON.stringify({ schemaVersion: 2, config: { digest: "sha256:" + sha256(config), size: config.length, mediaType: "application/vnd.oci.image.config.v1+json" }, layers: [{ digest: "sha256:" + sha256(compressed), size: compressed.length, mediaType: "application/vnd.oci.image.layer.v1.tar+gzip" }] }));
  const index = Buffer.from(JSON.stringify({ schemaVersion: 2, manifests: [{ digest: "sha256:" + sha256(image), size: image.length, mediaType: "application/vnd.oci.image.manifest.v1+json", platform: { os: "linux", architecture: "amd64" } }] }));
  const blobs = Object.fromEntries([config, image, compressed].map(b => ["blobs/sha256/" + sha256(b), b]));
  if (corrupt) blobs["blobs/sha256/" + sha256(image)] = Buffer.from("{}");
  return { bytes: tar({ "oci-layout": Buffer.from('{"imageLayoutVersion":"1.0.0"}'), "index.json": index, ...blobs }), policy: { origin, projectRoutes: ["/projects/test"], packages: { next: "test" }, debian: { libc6: "test" } } };
}
function runtime(kind = "publisher", finished = false) {
  const specs = Object.fromEntries(["source", "publisher"].map(k => [k, { timeout: "600s", steps: [{ entrypoint: "/usr/local/bin/node", args: ["/opt/estrada-ci/scripts/ci/run.mjs", k] }] }]));
  const policy = { status: "VERIFIED_DEPENDENCIES", controlCommit: commit, specs, repositoryResource: repo, sourceServiceAccount: account("source"), publisherServiceAccount: account("publisher"), buckets: { candidates: "estrada-test-candidates", evidence: "estrada-test-evidence" } };
  const step = { ...specs[kind].steps[0], name: imageRef, env: ["EE_BUILD_ID=$BUILD_ID"] };
  const trigger = { id: kind, name: kind === "source" ? "estrada-dev-ci" : "estrada-dev-publish", serviceAccount: account(kind), build: { steps: [step], timeout: "600s" }, repositoryEventConfig: { repository: repo, push: { branch: "^feature/corporate-redesign$" } } };
  const build = { id: kind, projectId: "estrada-engineering-dev", serviceAccount: account(kind), status: finished ? "SUCCESS" : "WORKING", buildTriggerId: kind, timeout: "600s", steps: [{ ...step, env: [`EE_BUILD_ID=${kind}`] }], options: { logging: "CLOUD_LOGGING_ONLY" }, substitutions: { BRANCH_NAME: "feature/corporate-redesign" }, sourceProvenance: { resolvedConnectedRepository: { revision: commit, repository: repo } } };
  return { build, trigger, policy };
}

test("bounded OCI inspection reads image without extracting or executing it", () => {
  const f = oci(), image = inspectOci(f.bytes, f.policy, commit);
  assert.match(image.manifestDigest, /^sha256:/); assert.equal(image.controls.secrets, "PASS");
});
for (const name of ["../escape", "/etc/escape", "a/../../escape", "a\\b"]) test(`hostile path rejected: ${name}`, () => assert.throws(() => readTar(tar({ [name]: Buffer.from("x") }))));
test("bad checksum and truncation rejected", () => {
  const b = tar({ file: Buffer.from("hello") }); b[0] ^= 1; assert.throws(() => readTar(b));
  assert.throws(() => readTar(tar({ file: Buffer.from("hello") }).subarray(0, 515)));
});
test("outer links and device entries cannot escape", () => {
  assert.throws(() => readTar(tar({ link: { type: "2" } }), { outer: true }));
  assert.throws(() => readTar(tar({ device: { type: "3" } })));
});
test("tampered blob rejected", () => { const f = oci({ corrupt: true }); assert.throws(() => inspectOci(f.bytes, f.policy, commit)); });
test("nested OCI indexes preserve exact digest graph", () => {
  const f = oci(), files = Object.fromEntries([...readTar(f.bytes, { outer: true })].map(([n, e]) => [n, e.bytes]));
  const inner = files["index.json"];
  files["blobs/sha256/" + sha256(inner)] = inner;
  files["index.json"] = Buffer.from(JSON.stringify({ schemaVersion: 2, manifests: [{ digest: "sha256:" + sha256(inner), size: inner.length, mediaType: "application/vnd.oci.image.index.v1+json" }] }));
  assert.equal(inspectOci(tar(files), f.policy, commit).indexDigest, "sha256:" + sha256(files["index.json"]));
});
test("unused blobs cannot smuggle unauthorized data into registry", () => {
  const f = oci(), files = Object.fromEntries([...readTar(f.bytes, { outer: true })].map(([n, e]) => [n, e.bytes]));
  const extra = Buffer.from("unused data"); files["blobs/sha256/" + sha256(extra)] = extra;
  assert.throws(() => inspectOci(tar(files), f.policy, commit), /Unreferenced/);
});
test("PAX ownership is interpreted, not ignored", () => {
  const entries = readTar(tar({ pax: { type: "x", bytes: Buffer.from("12 uid=1000\n") }, file: Buffer.from("x") }));
  assert.equal(entries.get("file").uid, 1000);
});
for (const [name, bytes] of [["app/.env", Buffer.from("secret")], ["usr/local/bin/npm", Buffer.from("x")], ["root/key", Buffer.from("-----BEGIN PRIVATE KEY-----")]]) {
  test(`forbidden ancestry rejected: ${name}`, () => { const f = oci({ extra: { [name]: bytes } }); assert.throws(() => inspectOci(f.bytes, f.policy, commit)); });
}
test("runtime cannot switch role or executable via parameters", () => {
  const f = runtime(); assert.equal(verifyRuntime(f.build, f.trigger, "publisher", f.policy).controlImage, imageRef);
  assert.throws(() => verifyRuntime(f.build, f.trigger, "source", f.policy));
  f.build.steps[0].args = ["/workspace/pwn.mjs"]; assert.throws(() => verifyRuntime(f.build, f.trigger, "publisher", f.policy));
});
test("runtime rejects Node environment injection, failure bypass and unpinned override", () => {
  for (const edit of [f => f.build.steps[0].env.push("NODE_OPTIONS=--import=/workspace/pwn.mjs"), f => f.build.steps[0].name = "evil:latest", f => f.build.steps[0].allowFailure = true]) {
    const f = runtime(); edit(f); assert.throws(() => verifyRuntime(f.build, f.trigger, "publisher", f.policy));
  }
});
test("GCS upload is create-only and exact generation reads are bound", async () => {
  const urls = [], io = cloudIo({ token: "TEST_NOT_A_REAL_TOKEN", fetcher: async (url, opt) => {
    urls.push(url); assert.equal(opt.redirect, "error");
    return new Response(JSON.stringify({ bucket: "estrada-test-evidence", name: "build/receipt.json", generation: "1", size: "2" }), { status: 200 });
  } });
  const ref = await io.createObject("estrada-test-evidence", "build/receipt.json", Buffer.from("{}"));
  assert.equal(ref.generation, "1"); assert.ok(urls[0].includes("ifGenerationMatch=0"));
  await assert.rejects(io.readObject("estrada-test-evidence", "build/receipt.json", "latest"));
});
test("registry rejects mutable repository or existing tag before write", async () => {
  for (const immutable of [false, true]) {
    const methods = [];
    const io = cloudIo({ token: "TEST_ONLY", fetcher: async (url, opt) => {
      methods.push(opt.method ?? "GET");
      return url.startsWith("https://artifactregistry.googleapis.com/") ? new Response(JSON.stringify({ format: "DOCKER", mode: "STANDARD_REPOSITORY", dockerConfig: { immutableTags: immutable } })) : new Response(null, { status: 200 });
    } });
    await assert.rejects(io.publish({}, "dev-review-" + commit + "-source"));
    assert.ok(methods.every(m => ["GET", "HEAD"].includes(m)));
  }
});
test("DB download verifies manifest/blob/freshness without Google credentials", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ee-db-"));
  try {
    const data = gzipSync(tar({ "trivy.db": Buffer.from("synthetic-db"), "metadata.json": Buffer.from(JSON.stringify({ Version: 2, UpdatedAt: "2026-12-12T14:00:00Z" })) }));
    const manifest = Buffer.from(JSON.stringify({ schemaVersion: 2, layers: [{ digest: "sha256:" + sha256(data), size: data.length }] }));
    const fetcher = async (url, opt) => {
      assert.ok(url.startsWith("https://ghcr.io/")); assert.notEqual(opt.headers?.Authorization, "Bearer GOOGLE");
      return new Response(url.includes("/token?") ? '{"token":"PUBLIC_TEST"}' : url.includes("/manifests/") ? manifest : data);
    };
    const result = await updateDatabase(dir, { fetcher, now: Date.parse("2026-12-12T15:00:00Z") });
    assert.equal(result.dbSchema, 2); assert.equal(fs.readFileSync(path.join(dir, "cache/db/trivy.db"), "utf8"), "synthetic-db");
  } finally { cleanup(dir); }
});
test("publisher mandatory failures cause ZERO registry/evidence writes", async () => {
  const f = runtime(), source = runtime("source", true), dir = fs.mkdtempSync(path.join(os.tmpdir(), "ee-publisher-"));
  const archive = oci(); Object.assign(f.policy, archive.policy);
  const hash = sha256(archive.bytes); f.build.substitutions = { _SOURCE_BUILD_ID: "source", _CANDIDATE_GENERATION: "7", _CANDIDATE_SHA256: hash };
  let writes = 0;
  const io = { build: async () => source.build, trigger: async () => source.trigger,
    readObject: async () => ({ bytes: archive.bytes, metadata: { bucket: f.policy.buckets.candidates, name: "source/candidate.tar", generation: "7", size: archive.bytes.length } }),
    publish: async () => { writes++; }, createObject: async () => { writes++; } };
  try {
    await assert.rejects(publishCandidate({ build: f.build, control: { controlImage: imageRef, controlCommit: commit }, policy: f.policy, io, work: dir, inspect: inspectOci, scan: async () => { throw new Error("Incomplete scan"); } }));
    assert.equal(writes, 0);
  } finally { cleanup(dir); }
});
test("publisher allows vulnerability-only candidate and binds authoritative receipt", async () => {
  const f = runtime(), source = runtime("source", true), dir = fs.mkdtempSync(path.join(os.tmpdir(), "ee-publisher-"));
  const archive = oci(); Object.assign(f.policy, archive.policy); const image = inspectOci(archive.bytes, archive.policy, commit);
  f.build.substitutions = { _SOURCE_BUILD_ID: "source", _CANDIDATE_GENERATION: "7", _CANDIDATE_SHA256: sha256(archive.bytes) };
  const report = { SchemaVersion: 2, ArtifactType: "container_image", Metadata: { ImageID: image.configDigest }, Results: [{ Class: "os-pkgs", Packages: [{}], Vulnerabilities: [{ Severity: "HIGH", VulnerabilityID: "CVE-TEST", PkgName: "libc6", InstalledVersion: "test" }] }, { Class: "lang-pkgs", Packages: [{}] }] };
  const scanner = { status: "COMPLETE", kind: "binary", version: "test", binarySha256: h, dbDigest: "sha256:" + h, dbSchema: 2, dbUpdatedAt: new Date().toISOString() };
  const writes = [];
  const io = { build: async () => source.build, trigger: async () => source.trigger,
    readObject: async () => ({ bytes: archive.bytes, metadata: { bucket: f.policy.buckets.candidates, name: "source/candidate.tar", generation: "7", size: archive.bytes.length } }),
    publish: async i => writes.push({ published: i.manifestDigest }),
    createObject: async (bucket, name, bytes) => { writes.push({ bucket, name, bytes }); return { name, generation: "8", sha256: sha256(bytes) }; } };
  try {
    const out = await publishCandidate({ build: f.build, control: { controlImage: imageRef, controlCommit: commit }, policy: f.policy, io, work: dir, inspect: inspectOci, scan: async () => ({ report, scanner, bytes: Buffer.from(JSON.stringify(report)) }) });
    assert.equal(out.vulnerabilityPolicy, "PROMOTION_BLOCKED"); assert.equal(writes.length, 3);
    const receipt = JSON.parse(writes[2].bytes); assert.equal(receipt.configDigest, image.configDigest); assert.equal(receipt.candidate.generation, "7");
  } finally { cleanup(dir); }
});
test("bootstrap rejects unverified dependencies before using them", () => assert.throws(() => validateDependencies({ status: "UNVERIFIED" }, ".")));
test("matching release hashes never masquerades as signature verification", () => {
  const bytes = Buffer.from("synthetic-tool"), bundle = Buffer.from("synthetic-bundle");
  const result = checkAsset({ version: "0.0.0", assetSha256: sha256(bytes), bundleSha256: sha256(bundle) }, bytes, bundle);
  assert.equal(result.signatureVerified, false); assert.equal(result.status, "HASH_MATCHED_ONLY");
  assert.throws(() => checkAsset({ assetSha256: h }, bytes));
});

function sourceFixture() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ee-source-"));
  const root = path.join(dir, "source"), work = path.join(dir, "work"); fs.mkdirSync(root); fs.mkdirSync(work);
  for (const relative of allowedFiles("review")) {
    const p = path.join(root, relative); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, "synthetic source");
  }
  fs.writeFileSync(path.join(root, ".env"), "NOT_A_SECRET_TEST_ONLY");
  const { build, policy } = runtime("source");
  policy.sourceBaseline = { Dockerfile: sha256(Buffer.from("synthetic source")) };
  policy.buildkitImage = "us-east1-docker.pkg.dev/estrada-engineering-dev/estrada-engineering/ci-buildkit@sha256:" + h;
  return { dir, root, work, build, policy };
}
test("source adapter works without fabricated .git and excludes local env files", () => {
  const f = sourceFixture();
  try {
    const result = prepareSource(f.root, path.join(f.work, "context"), f.build, f.policy);
    assert.equal(result.provenance.sourceType, "cloud-build-connected-repository"); assert.equal(result.provenance.baseCommit, commit);
    assert.equal(fs.existsSync(path.join(f.work, "context/.env")), false); assert.equal(fs.existsSync(path.join(f.work, "context/.git")), false);
  } finally { cleanup(f.dir); }
});
test("source adapter rejects altered control baseline", () => {
  const f = sourceFixture();
  try { fs.writeFileSync(path.join(f.root, "Dockerfile"), "changed"); assert.throws(() => prepareSource(f.root, path.join(f.work, "context"), f.build, f.policy)); }
  finally { cleanup(f.dir); }
});
test("source build uses only verified builder, inspected OCI and create-only upload", async () => {
  const f = sourceFixture(), calls = [], archive = oci(); Object.assign(f.policy, archive.policy);
  try {
    const result = await buildCandidate({ ...f, execute: (name, args) => {
      calls.push({ name, args }); if (args[0] === "build") fs.writeFileSync(args[args.indexOf("--output") + 1].slice("type=oci,dest=".length), archive.bytes);
    }, inspect: inspectOci, io: { createObject: async (b, name, bytes) => {
      assert.equal(b, f.policy.buckets.candidates); assert.equal(name, "source/candidate.tar");
      return { name, generation: "1", sha256: sha256(bytes) };
    } } });
    assert.equal(result.generation, "1"); assert.equal(calls[0].args[0], "create"); assert.equal(calls.at(-1).args[0], "rm");
    assert.ok(calls[1].args.includes("APP_SOURCE_REVISION=" + commit));
  } finally { cleanup(f.dir); }
});
