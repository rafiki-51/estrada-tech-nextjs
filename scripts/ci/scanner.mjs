import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { gunzipSync } from "node:zlib";
import { limitedFetch } from "./cloud-io.mjs";
import { readTar, json, limits } from "./archive.mjs";
import { sha256, verifyScan } from "./gates.mjs";

export async function updateDatabase(work, { fetcher = fetch, now = Date.now() } = {}) {
  const tokenResponse = await limitedFetch("https://ghcr.io/token?service=ghcr.io&scope=repository:aquasecurity/trivy-db:pull", {}, 16384, fetcher);
  const token = json(tokenResponse.bytes).token; assert.ok(token);
  const base = "https://ghcr.io/v2/aquasecurity/trivy-db";
  const get = (url, max) => limitedFetch(url, { headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.oci.image.manifest.v1+json" } }, max, fetcher);
  const manifestBytes = (await get(base + "/manifests/2", limits.json)).bytes;
  const manifest = json(manifestBytes); assert.equal(manifest.schemaVersion, 2); assert.equal(manifest.layers?.length, 1);
  const d = manifest.layers[0]; assert.match(d.digest, /^sha256:[a-f0-9]{64}$/);
  // GHCR public blobs may redirect to GitHub's signed asset host. Never forward
  // the registry token across origins and never follow a candidate URL.
  const blobUrl = base + "/blobs/" + d.digest;
  const first = await fetcher(blobUrl, { headers: { Authorization: `Bearer ${token}` }, redirect: "manual", signal: AbortSignal.timeout(120000) });
  let compressed;
  if ([301, 302, 307, 308].includes(first.status)) {
    const next = new URL(first.headers.get("Location"), blobUrl);
    assert.equal(next.protocol, "https:"); assert.equal(next.hostname, "pkg-containers.githubusercontent.com");
    compressed = (await limitedFetch(next.href, {}, limits.layer, fetcher)).bytes;
  } else {
    assert.ok(first.ok);
    const chunks = []; let total = 0;
    for await (const chunk of first.body ?? []) { total += chunk.length; assert.ok(total <= limits.layer); chunks.push(chunk); }
    compressed = Buffer.concat(chunks);
  }
  assert.equal(d.size, compressed.length); assert.equal("sha256:" + sha256(compressed), d.digest);
  const entries = readTar(gunzipSync(compressed, { maxOutputLength: limits.layer }));
  const dbDir = path.join(work, "cache/db"); fs.mkdirSync(dbDir, { recursive: true, mode: 0o700 });
  for (const name of ["trivy.db", "metadata.json"]) {
    const e = entries.get(name); assert.equal(e?.type, "0", "DB must contain bounded regular files");
    fs.writeFileSync(path.join(dbDir, name), e.bytes, { flag: "wx", mode: 0o600 });
  }
  assert.ok([...entries.values()].every(e => ["trivy.db", "metadata.json"].includes(e.name)), "Unexpected DB files");
  const meta = json(entries.get("metadata.json").bytes); assert.equal(meta.Version, 2);
  const age = now - Date.parse(meta.UpdatedAt); assert.ok(age >= 0 && age < 24 * 3600_000, "DB expired or future-dated");
  return { dbDigest: "sha256:" + sha256(manifestBytes), dbUpdatedAt: meta.UpdatedAt, dbSchema: meta.Version, cache: path.join(work, "cache") };
}
export async function scanCandidate({ archive, image, work, policy, execute, fetcher, now = Date.now() }) {
  const db = await updateDatabase(work, { fetcher, now });
  const reportFile = path.join(work, "scan.json");
  execute("trivy", ["image", "--input", archive, "--platform", "linux/amd64", "--format", "json", "--output", reportFile,
    "--scanners", "vuln,secret", "--list-all-pkgs", "--skip-db-update", "--skip-java-db-update", "--skip-check-update",
    "--cache-dir", db.cache, "--offline-scan", "--timeout", "5m"]);
  const bytes = fs.readFileSync(reportFile), report = json(bytes);
  assert.equal(report.Metadata?.ImageID, image.configDigest);
  const scanner = { status: "COMPLETE", kind: "binary", version: policy.binaries.trivy.version,
    binarySha256: policy.binaries.trivy.sha256,
    dbDigest: db.dbDigest, dbUpdatedAt: db.dbUpdatedAt, dbSchema: db.dbSchema };
  verifyScan(report, scanner, now, 24);
  return { bytes, report, scanner };
}
