// Run from the ADMINISTRATIVELY APPROVED control revision, never candidate code.
// Read-only network verification, then local files only. Never runs Terraform.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { promotionGate, requireTrust, requireToolPins, sha256, repository } from "./gates.mjs";

export async function observeReceipt(ref, trust, accessToken) {
  const get = async (url, binary = false) => {
    const response = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` }, redirect: "error", signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw new Error(`Verification read failed (${response.status}); no credentials logged`);
    return binary ? Buffer.from(await response.arrayBuffer()) : response.json();
  };
  const object = async (bucket, name, generation) => {
    if (!/^[1-9][0-9]*$/.test(String(generation))) throw new Error("Exact object generation required");
    const base = `https://storage.googleapis.com/storage/v1/b/${encodeURIComponent(bucket)}/o/${encodeURIComponent(name)}?generation=${generation}`;
    return { metadata: await get(base), bytes: await get(base + "&alt=media", true) };
  };
  const receipt = await object(trust.evidenceBucket, ref.name, ref.generation);
  if (sha256(receipt.bytes) !== ref.sha256) throw new Error("Receipt hash mismatch");
  const r = JSON.parse(receipt.bytes);
  const report = await object(trust.evidenceBucket, r.report.name, r.report.generation);
  const build = id => {
    if (!/^[a-zA-Z0-9-]+$/.test(id)) throw new Error("Invalid build ID");
    return get(`https://cloudbuild.googleapis.com/v1/projects/${trust.project}/locations/us-east1/builds/${id}`);
  };
  if (r.image !== repository + "@" + r.manifestDigest || !/^sha256:[a-f0-9]{64}$/.test(r.manifestDigest) || !/^sha256:[a-f0-9]{64}$/.test(r.indexDigest)) throw new Error("Invalid image reference");
  // Read registry blobs by digest; never execute or unpack the candidate.
  const registry = "https://us-east1-docker.pkg.dev/v2/estrada-engineering-dev/estrada-engineering/estrada-engineering";
  const manifestBytes = await get(`${registry}/manifests/${r.manifestDigest}`, true);
  const manifest = JSON.parse(manifestBytes);
  if (!/^sha256:[a-f0-9]{64}$/.test(manifest.config?.digest ?? "")) throw new Error("Invalid config digest");
  const indexBytes = await get(`${registry}/manifests/${r.indexDigest}`, true), indexChildren = {};
  async function indices(value, depth = 0) {
    if (depth >= 12 || !Array.isArray(value.manifests)) throw new Error("Invalid OCI graph");
    for (const d of value.manifests) if (/image\.index|manifest\.list/.test(d.mediaType ?? "")) {
      if (!/^sha256:[a-f0-9]{64}$/.test(d.digest)) throw new Error("Invalid index digest");
      if (Object.keys(indexChildren).length > 4096) throw new Error("OCI graph limit");
      if (!indexChildren[d.digest]) {
        const bytes = await get(`${registry}/manifests/${d.digest}`, true);
        if ("sha256:" + sha256(bytes) !== d.digest) throw new Error("OCI index substitution");
        indexChildren[d.digest] = bytes; await indices(JSON.parse(bytes), depth + 1);
      }
    }
  }
  await indices(JSON.parse(indexBytes));
  return { receiptBytes: receipt.bytes, receiptMetadata: receipt.metadata, receiptRef: ref,
    reportBytes: report.bytes, reportMetadata: report.metadata,
    sourceBuild: await build(r.sourceBuildId), publisherBuild: await build(r.publisherBuildId),
    indexBytes, indexChildren,
    manifestBytes, configBytes: await get(`${registry}/blobs/${manifest.config.digest}`, true) };
}

export async function prepareRelease({ root, ref, trust, tools, exceptions, decision, token }) {
  requireTrust(trust); requireToolPins(tools);
  if (!decision?.approvedBy || !decision?.reference || !Number.isFinite(Date.parse(decision?.approvedAt)) || Date.parse(decision.approvedAt) > Date.now()) throw new Error("Explicit owner release decision required");
  const observation = await observeReceipt(ref, trust, token);
  const result = promotionGate(observation, trust, tools, exceptions);
  result.releaseDecisionSha256 = sha256(JSON.stringify(decision));
  const bytes = JSON.stringify(result, null, 2) + "\n";
  const dir = path.join(root, "infra/environments/dev/.promotion");
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  fs.writeFileSync(path.join(dir, "verified.json"), bytes, { mode: 0o600 });
  const release = { schemaVersion: 1, kind: "verified-candidate", image: result.image,
    verificationSha256: sha256(bytes), decisionSha256: result.releaseDecisionSha256, decision };
  fs.writeFileSync(path.join(root, "release/dev.json"), JSON.stringify(release, null, 2) + "\n");
  fs.writeFileSync(path.join(root, "infra/environments/dev/release.auto.tfvars.json"), JSON.stringify({ image: result.image }, null, 2) + "\n");
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    // Explicit files are operator decisions, never paths coming from candidates.
    if (process.argv.length !== 4) throw new Error("Usage: node scripts/ci/verify-release.mjs receipt-reference.json owner-decision.json");
    const root = process.cwd();
    const load = p => JSON.parse(fs.readFileSync(p, "utf8"));
    const trust = load("security/ci-trust.json"), tools = load("security/ci-tools.json");
    requireTrust(trust); requireToolPins(tools); // Fail BEFORE obtaining a token.
    const gcloud = process.platform === "win32" ? "gcloud.cmd" : "gcloud";
    const auth = spawnSync(gcloud, ["auth", "print-access-token", "--configuration=estrada-engineering-dev", "--project=estrada-engineering-dev", "--billing-project=estrada-engineering-dev", "--quiet"], { encoding: "utf8", shell: process.platform === "win32", stdio: ["ignore", "pipe", "pipe"] });
    if (auth.status !== 0) throw new Error("Authentication failed; credentials not logged");
    const result = await prepareRelease({ root, ref: load(process.argv[2]), decision: load(process.argv[3]), trust, tools, exceptions: load("security/dev-artifact-exceptions.json"), token: auth.stdout.trim() });
    console.log(JSON.stringify({ image: result.image, expiresAt: result.expiresAt, verified: true }));
  } catch { console.error("Release blocked: verification failed; untrusted details and credentials withheld"); process.exitCode = 1; }
}
