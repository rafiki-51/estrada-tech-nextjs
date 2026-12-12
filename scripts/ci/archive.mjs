// Hostile archives are DATA. No extraction, eval, imports or container startup.
import assert from "node:assert/strict";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import { sha256 } from "./gates.mjs";
export const limits = Object.freeze({ archive: 768 * 1024 ** 2, expanded: 1536 * 1024 ** 2, layer: 384 * 1024 ** 2, entries: 150000, json: 16 * 1024 ** 2 });
const octal = b => { const s = b.toString("ascii").replace(/\0/g, "").trim(); assert.match(s, /^[0-7]*$/); return s ? parseInt(s, 8) : 0; };
const text = b => b.toString("utf8").replace(/\0.*$/s, "");
export function safeName(value) {
  const name = value.replace(/^\.\//, "").replace(/\/$/, "");
  assert.ok(name && !name.includes("\\") && !name.includes("\0") && !name.startsWith("/") && !name.split("/").some(p => p === ".." || p === "." || !p), "Unsafe archive path");
  return name;
}
export function readTar(bytes, { outer = false } = {}) {
  assert.ok(bytes.length <= (outer ? limits.archive : limits.layer), "Archive size limit");
  const entries = new Map(); let pax = {}, longName, offset = 0, ended = false;
  while (offset + 512 <= bytes.length) {
    const h = bytes.subarray(offset, offset + 512); offset += 512;
    if (h.every(b => b === 0)) { ended = true; assert.ok(bytes.subarray(offset).every(b => b === 0), "Trailing archive data"); break; }
    const checksum = [...h].reduce((a, b, i) => a + (i >= 148 && i < 156 ? 32 : b), 0);
    assert.equal(checksum, octal(h.subarray(148, 156)), "TAR checksum mismatch");
    const size = octal(h.subarray(124, 136));
    assert.ok(Number.isSafeInteger(size) && offset + Math.ceil(size / 512) * 512 <= bytes.length, "Truncated TAR");
    const body = bytes.subarray(offset, offset + size); offset += Math.ceil(size / 512) * 512;
    const type = String.fromCharCode(h[156] || 48);
    if (type === "x") {
      assert.ok(body.length <= 65536); let p = 0; pax = {};
      while (p < body.length) {
        const space = body.indexOf(32, p); assert.ok(space > p);
        const len = Number(body.subarray(p, space).toString()); assert.ok(Number.isInteger(len) && len > space - p + 1 && p + len <= body.length);
        const row = body.subarray(space + 1, p + len).toString(); assert.ok(row.endsWith("\n"));
        const eq = row.indexOf("="); assert.ok(eq > 0); const key = row.slice(0, eq);
        assert.ok(["path", "linkpath", "mtime", "atime", "ctime", "uid", "gid", "uname", "gname"].includes(key), "Unsupported PAX feature");
        pax[key] = row.slice(eq + 1, -1); p += len;
      } continue;
    }
    if (type === "L") { assert.ok(body.length < 4096); longName = text(body); continue; }
    assert.ok(["0", "5", "1", "2"].includes(type), "Unsupported TAR entry type");
    const prefix = text(h.subarray(345, 500));
    const name = safeName(pax.path ?? longName ?? (prefix ? prefix + "/" : "") + text(h.subarray(0, 100)));
    assert.ok(!entries.has(name), "Duplicate archive path");
    if (outer) assert.ok(type === "0" || type === "5", "Outer archive links forbidden");
    for (const key of ["uid", "gid"]) if (pax[key] !== undefined) assert.match(pax[key], /^[0-9]+$/);
    entries.set(name, { name, type, bytes: body, uid: Number(pax.uid ?? octal(h.subarray(108, 116))), gid: Number(pax.gid ?? octal(h.subarray(116, 124))), mode: octal(h.subarray(100, 108)), link: pax.linkpath ?? text(h.subarray(157, 257)) });
    assert.ok(entries.size <= limits.entries, "Archive entry limit"); pax = {}; longName = undefined;
  }
  assert.ok(ended && Object.keys(pax).length === 0 && !longName, "Incomplete archive termination");
  return entries;
}
export function json(bytes) { assert.ok(bytes?.length <= limits.json); return JSON.parse(bytes.toString("utf8")); }
export function inspectOci(bytes, policy, sourceCommit) {
  const outer = readTar(bytes, { outer: true });
  const get = name => { const e = outer.get(name); assert.equal(e?.type, "0"); return e.bytes; };
  assert.equal(json(get("oci-layout")).imageLayoutVersion, "1.0.0");
  for (const e of outer.values()) if (e.type === "0") {
    assert.ok(["index.json", "oci-layout"].includes(e.name) || /^blobs\/sha256\/[a-f0-9]{64}$/.test(e.name), "Unauthorized OCI file");
    if (e.name.startsWith("blobs/")) assert.equal(sha256(e.bytes), e.name.split("/").at(-1), "Blob digest mismatch");
  }
  const blob = d => { assert.match(d, /^sha256:[a-f0-9]{64}$/); return get("blobs/sha256/" + d.slice(7)); };
  const indexBytes = get("index.json"), index = json(indexBytes);
  assert.equal(index.schemaVersion, 2);
  const platforms = [], attestations = []; let descriptors = 0;
  function select(container, depth = 0) {
    assert.ok(depth < 12 && Array.isArray(container.manifests), "Invalid/nested OCI index");
    for (const d of container.manifests) {
      assert.ok(++descriptors < 4096);
      const m = json(blob(d.digest));
      if (m.manifests) select(m, depth + 1);
      else {
        const c = json(blob(m.config.digest));
        if (c.os === "linux" && c.architecture === "amd64") platforms.push(d);
        else { assert.equal(d.annotations?.["vnd.docker.reference.type"], "attestation-manifest", "Unexpected extra image platform"); attestations.push(d); }
      }
    }
  }
  select(index);
  assert.equal(platforms.length, 1, "One linux/amd64 manifest required");
  const manifestDigest = platforms[0].digest, manifestBytes = blob(manifestDigest), manifest = json(manifestBytes);
  for (const a of attestations) assert.equal(a.annotations["vnd.docker.reference.digest"], manifestDigest);
  const configBytes = blob(manifest.config.digest), config = json(configBytes);
  assert.equal(config.os, "linux"); assert.equal(config.architecture, "amd64");
  assert.equal(config.config?.User, "node");
  assert.deepEqual(config.config.Entrypoint, ["node", "scripts/container-entrypoint.mjs"]);
  assert.ok(config.config.Env?.includes("NODE_ENV=production") && config.config.Env.includes("NEXT_TELEMETRY_DISABLED=1"));
  const merged = new Map(); let expanded = 0, count = 0;
  const secret = /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|\bya29\.[a-zA-Z0-9_-]{20,}|\bgh[pousr]_[A-Za-z0-9]{30,}|\b(?:AKIA|ASIA)[A-Z0-9]{16}\b|\bAIza[0-9A-Za-z_-]{35}\b/;
  assert.ok(!secret.test(configBytes.toString("latin1")), "Secret in image configuration");
  const forbidden = /(?:^|\/)(?:\.env[^/]*|\.git|\.terraform|\.npmrc|\.aws|credentials[^/]*\.json|application_default_credentials\.json|AGENTS\.md|MIGRACION-GCP\.md|PORTAFOLIO[^/]*|project-candidates\.ts|estradatechsolutions\.com[^/]*\.txt)(?:\/|$)|^infra\/|src\/content\/projects\.ts$/;
  const excludedTools = /^(?:usr\/local\/lib\/node_modules\/(?:npm|corepack)(?:\/|$)|opt\/yarn[^/]*(?:\/|$)|usr\/local\/bin\/(?:npm|npx|yarn|yarnpkg|corepack)$)/;
  assert.equal(manifest.layers.length, config.rootfs?.diff_ids?.length);
  for (const [i, descriptor] of manifest.layers.entries()) {
    const compressed = blob(descriptor.digest);
    assert.equal(descriptor.size, compressed.length);
    assert.ok(/tar(?:\+gzip|\.gzip)?$/.test(descriptor.mediaType), "Unsupported layer encoding");
    const layer = compressed[0] === 0x1f && compressed[1] === 0x8b ? gunzipSync(compressed, { maxOutputLength: limits.layer }) : compressed;
    assert.equal("sha256:" + sha256(layer), config.rootfs.diff_ids[i]);
    expanded += layer.length; assert.ok(expanded <= limits.expanded);
    for (const e of readTar(layer).values()) {
      assert.ok(++count <= limits.entries);
      assert.ok(!forbidden.test(e.name) && !excludedTools.test(e.name), "Forbidden content/tool in an image layer");
      assert.ok(!secret.test(e.bytes.toString("latin1")) && !secret.test(e.link), "Secret detected; value withheld");
      assert.ok(!/^var\/(?:lib\/apt\/lists|cache\/apt\/archives)\/.+/.test(e.name) || e.type === "5", "APT caches in final ancestry");
      const base = path.posix.basename(e.name), dir = path.posix.dirname(e.name);
      if (base === ".wh..wh..opq") for (const k of merged.keys()) { if (k.startsWith(dir + "/")) merged.delete(k); }
      else if (base.startsWith(".wh.")) { const target = path.posix.join(dir, base.slice(4)); for (const k of merged.keys()) if (k === target || k.startsWith(target + "/")) merged.delete(k); }
      else merged.set(e.name, e);
    }
  }
  const read = name => { const e = merged.get(name); assert.equal(e?.type, "0", "Required regular file absent"); return e.bytes; };
  const app = json(read("app/.app-build/manifest.json")), ready = json(read("app/.app-build/ready.json"));
  for (const [name, hash] of Object.entries(policy.runtimeScripts ?? {})) assert.equal(sha256(read("app/" + name)), hash, "Runtime control script changed");
  assert.equal(app.appEnv, "dev"); assert.equal(app.profile, "review"); assert.equal(app.origin, policy.origin);
  assert.equal(app.indexable, false); assert.equal(app.vercel, false); assert.equal(app.revision, sourceCommit);
  assert.equal(app.provenance?.baseCommit, sourceCommit);
  assert.match(app.provenance?.contextDigest ?? "", /^[a-f0-9]{64}$/);
  assert.equal(ready.artifactId, app.artifactId); assert.equal(ready.manifestHash, sha256(read("app/.app-build/manifest.json")));
  assert.equal(ready.nextBuildId, read("app/.app-next/BUILD_ID").toString().trim());
  const projects = Object.keys(json(read("app/.app-next/prerender-manifest.json")).routes).filter(p => p.startsWith("/projects/")).sort();
  assert.deepEqual(projects, [...policy.projectRoutes].sort());
  for (const [name, version] of Object.entries(policy.packages)) assert.equal(json(read(`app/node_modules/${name}/package.json`)).version, version);
  const dpkg = read("var/lib/dpkg/status").toString();
  for (const [name, version] of Object.entries(policy.debian)) {
    const p = dpkg.split(/\n\n/).find(p => p.startsWith(`Package: ${name}\n`)); assert.equal(p?.match(/^Version: (.+)$/m)?.[1], version);
  }
  assert.ok(read("etc/passwd").toString().split("\n").some(l => l.startsWith("node:") && l.split(":")[2] === "1000"));
  for (const e of merged.values()) if (e.name.startsWith("app/") && e.name !== "app/.app-next/cache" && !e.name.startsWith("app/.app-next/cache/") && ["0", "5"].includes(e.type)) {
    assert.equal(e.uid, 0); assert.equal(e.gid, 0); assert.equal(e.mode & 0o222, 0);
  }
  // Validate the complete descriptor graph before any remote upload.
  const manifests = new Map(), visited = new Set();
  function visit(descriptor) {
    const b = blob(descriptor.digest); assert.equal(descriptor.size, b.length);
    if (visited.has(descriptor.digest)) return;
    visited.add(descriptor.digest); assert.ok(visited.size < 4096, "Descriptor graph limit");
    if (/image\.(?:index|manifest)|manifest\.list|manifest\.v2/.test(descriptor.mediaType)) {
      const m = json(b); assert.equal(m.schemaVersion, 2);
      for (const child of m.manifests ?? [m.config, ...(m.layers ?? [])]) visit(child);
      manifests.set(descriptor.digest, { bytes: b, mediaType: descriptor.mediaType });
    }
  }
  for (const d of index.manifests) visit(d);
  for (const e of outer.values()) if (e.name.startsWith("blobs/") && e.type === "0") {
    assert.ok(visited.has("sha256:" + e.name.split("/").at(-1)), "Unreferenced OCI blob forbidden");
    assert.ok(!secret.test(e.bytes.toString("latin1")), "Secret in OCI metadata");
  }
  return { indexBytes, manifestBytes, configBytes, indexDigest: "sha256:" + sha256(indexBytes), manifestDigest,
    configDigest: manifest.config.digest, artifactId: app.artifactId, contextDigest: app.provenance.contextDigest,
    blobs: new Map([...outer.values()].filter(e => e.name.startsWith("blobs/") && e.type === "0").map(e => ["sha256:" + e.name.split("/").at(-1), e.bytes])), manifests,
    controls: Object.fromEntries(["integrity", "source", "configuration", "authorizedContent", "secrets", "layers"].map(k => [k, "PASS"])) };
}
