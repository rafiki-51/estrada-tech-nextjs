// Fixed service endpoints; no candidate-selected URLs or redirect credentials.
import assert from "node:assert/strict";
import { sha256 } from "./gates.mjs";
const project = "estrada-engineering-dev";
export async function limitedFetch(url, options = {}, max = 32 * 1024 ** 2, fetcher = fetch) {
  const r = await fetcher(url, { ...options, redirect: "error", signal: AbortSignal.timeout(120000) });
  assert.ok(r.ok, `Service request failed (${r.status}); response and credentials withheld`);
  const chunks = []; let size = 0;
  for await (const chunk of r.body ?? []) { size += chunk.length; assert.ok(size <= max, "Response size limit"); chunks.push(chunk); }
  return { bytes: Buffer.concat(chunks), headers: r.headers, status: r.status };
}
export async function metadataToken(fetcher = fetch) {
  const r = await limitedFetch("http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token", { headers: { "Metadata-Flavor": "Google" } }, 16384, fetcher);
  assert.equal(r.headers.get("Metadata-Flavor"), "Google");
  const token = JSON.parse(r.bytes); assert.ok(token.access_token && token.expires_in > 0); return token.access_token;
}
export function cloudIo({ token, fetcher = fetch }) {
  const request = (url, options = {}, max) => limitedFetch(url, { ...options, headers: { ...options.headers, Authorization: `Bearer ${token}` } }, max, fetcher);
  const api = async url => JSON.parse((await request(url)).bytes);
  const id = value => { assert.match(value, /^[A-Za-z0-9-]+$/); return value; };
  const bucket = value => { assert.match(value, /^estrada-[a-z0-9-]+$/); return value; };
  const objectName = value => { assert.ok(typeof value === "string" && value.length < 1024 && !value.split("/").some(p => p === ".." || !p)); return encodeURIComponent(value); };
  return {
    build: buildId => api(`https://cloudbuild.googleapis.com/v1/projects/${project}/locations/us-east1/builds/${id(buildId)}`),
    trigger: triggerId => api(`https://cloudbuild.googleapis.com/v1/projects/${project}/locations/us-east1/triggers/${id(triggerId)}`),
    async readObject(b, name, generation, max = 768 * 1024 ** 2) {
      assert.match(String(generation), /^[1-9][0-9]*$/);
      const url = `https://storage.googleapis.com/storage/v1/b/${bucket(b)}/o/${objectName(name)}?generation=${generation}`;
      return { metadata: await api(url), bytes: (await request(url + "&alt=media", {}, max)).bytes };
    },
    async createObject(b, name, bytes, type = "application/octet-stream") {
      // A collision is fatal, never overwrite/retry it under a different identity.
      const url = `https://storage.googleapis.com/upload/storage/v1/b/${bucket(b)}/o?uploadType=media&ifGenerationMatch=0&name=${objectName(name)}`;
      const r = JSON.parse((await request(url, { method: "POST", headers: { "Content-Type": type }, body: bytes })).bytes);
      assert.equal(r.bucket, b); assert.equal(r.name, name); assert.equal(Number(r.size), bytes.length);
      assert.match(String(r.generation), /^[1-9][0-9]*$/);
      return { name, generation: String(r.generation), sha256: sha256(bytes) };
    },
    async publish(image, tag) {
      assert.match(tag, /^dev-review-[a-f0-9]{40}-[a-zA-Z0-9-]+$/);
      const repo = await api("https://artifactregistry.googleapis.com/v1/projects/estrada-engineering-dev/locations/us-east1/repositories/estrada-engineering");
      assert.equal(repo.format, "DOCKER"); assert.equal(repo.mode, "STANDARD_REPOSITORY");
      assert.equal(repo.dockerConfig?.immutableTags, true); assert.ok(!repo.kmsKeyName);
      const base = "https://us-east1-docker.pkg.dev/v2/estrada-engineering-dev/estrada-engineering/estrada-engineering";
      const auth = { Authorization: `Bearer ${token}` };
      const existing = await fetcher(`${base}/manifests/${tag}`, { method: "HEAD", headers: auth, redirect: "error", signal: AbortSignal.timeout(30000) });
      assert.equal(existing.status, 404, "Tag must be confirmed absent, not unauthorized or overwritten");
      for (const [digest, bytes] of image.blobs) {
        const head = await fetcher(`${base}/blobs/${digest}`, { method: "HEAD", headers: auth, redirect: "error", signal: AbortSignal.timeout(30000) });
        if (head.status === 200) continue;
        assert.equal(head.status, 404);
        const start = await request(`${base}/blobs/uploads/`, { method: "POST" });
        const next = new URL(start.headers.get("Location"), base);
        assert.equal(next.origin, new URL(base).origin); assert.ok(next.pathname.startsWith(new URL(base).pathname + "/blobs/uploads/"));
        next.searchParams.set("digest", digest);
        await request(next.href, { method: "PUT", headers: { "Content-Type": "application/octet-stream" }, body: bytes });
      }
      for (const [digest, m] of image.manifests) await request(`${base}/manifests/${digest}`, { method: "PUT", headers: { "Content-Type": m.mediaType }, body: m.bytes });
      await request(`${base}/manifests/${tag}`, { method: "PUT", headers: { "Content-Type": "application/vnd.oci.image.index.v1+json" }, body: image.indexBytes });
      for (const [digest, bytes] of [[image.indexDigest, image.indexBytes], [image.manifestDigest, image.manifestBytes]]) {
        const remote = await request(`${base}/manifests/${digest}`, { headers: { Accept: "application/vnd.oci.image.index.v1+json, application/vnd.oci.image.manifest.v1+json" } });
        assert.equal(sha256(remote.bytes), sha256(bytes), "Remote manifest differs");
      }
      const config = await request(`${base}/blobs/${image.configDigest}`);
      assert.equal("sha256:" + sha256(config.bytes), image.configDigest);
    },
  };
}
