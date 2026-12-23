// Local, dependency-free archive inspection. Never starts a container or contacts a service.
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { gunzipSync } from "node:zlib";
import { sha256 } from "../scripts/artifact-validation.mjs";
import { forbiddenText, candidates, publishedCandidates } from "../scripts/inspect-artifact.mjs";

function tarEntries(bytes) {
  const entries = [];
  let offset = 0, longPath, pax = {};
  const text = (header, start, length) => header.subarray(start, start + length).toString("utf8").replace(/\0.*$/s, "");
  while (offset + 512 <= bytes.length) {
    const header = bytes.subarray(offset, offset + 512);
    if (header.every(value => value === 0)) break;
    const size = parseInt(text(header, 124, 12).trim(), 8) || 0;
    assert.ok(size >= 0 && offset + 512 + size <= bytes.length, "TAR truncado");
    const type = text(header, 156, 1) || "0";
    const content = bytes.subarray(offset + 512, offset + 512 + size);
    const prefix = text(header, 345, 155);
    let name = text(header, 0, 100);
    if (prefix) name = `${prefix}/${name}`;
    offset += 512 + Math.ceil(size / 512) * 512;
    if (type === "L") { longPath = content.toString("utf8").replace(/\0.*$/s, "").trimEnd(); continue; }
    if (type === "x" || type === "g") {
      for (const line of content.toString("utf8").split("\n")) {
        const match = /^\d+ ([^=]+)=(.*)$/.exec(line);
        if (match) pax[match[1]] = match[2];
      }
      continue;
    }
    name = pax.path ?? longPath ?? name;
    entries.push({ name: name.replace(/^\.\//, "").replace(/\/$/, ""), type, content, uid: parseInt(text(header, 108, 8), 8) || 0, gid: parseInt(text(header, 116, 8), 8) || 0, mode: parseInt(text(header, 100, 8), 8) || 0 });
    pax = {}; longPath = undefined;
  }
  return entries;
}

const [archive, profile] = process.argv.slice(2);
assert.ok(archive && ["public", "review"].includes(profile), "Indicar archivo local de imagen y perfil");
const outer = new Map(tarEntries(fs.readFileSync(archive)).map(entry => [entry.name, entry]));
const manifest = JSON.parse(outer.get("manifest.json").content.toString("utf8"));
assert.equal(manifest.length, 1);
const image = manifest[0];
const configBytes = outer.get(image.Config).content;
const imageConfig = JSON.parse(configBytes.toString("utf8"));
assert.equal(imageConfig.architecture, "amd64"); assert.equal(imageConfig.os, "linux");
assert.equal(imageConfig.config.User, "node");
assert.deepEqual(imageConfig.config.Entrypoint, ["node", "scripts/container-entrypoint.mjs"]);
assert.ok(imageConfig.config.Env.includes("NEXT_TELEMETRY_DISABLED=1"));
assert.ok(imageConfig.config.Env.includes("NODE_ENV=production"));
const markers = forbiddenText().flatMap(value => [Buffer.from(value), Buffer.from(JSON.stringify(value).slice(1, -1))]);
const forbiddenPath = /(?:^|\/)(?:\.env[^/]*|project-candidates\.ts|PORTAFOLIO[^/]*|MIGRACION-GCP\.md|AGENTS\.md|estradatechsolutions\.com[^/]*\.txt)$|src\/content\/projects\.ts/;
const merged = new Map();
let inspectedEntries = 0, inspectedBytes = 0;
if (profile === "public") for (const marker of markers) assert.ok(!configBytes.includes(marker), "Contenido privado en configuración de imagen");
for (const layerName of image.Layers) {
  const blob = outer.get(layerName).content;
  const layer = blob[0] === 0x1f && blob[1] === 0x8b ? gunzipSync(blob) : blob;
  for (const entry of tarEntries(layer)) {
    inspectedEntries++; inspectedBytes += entry.content.length;
    assert.ok(!forbiddenPath.test(entry.name), "Archivo excluido presente en una capa de imagen");
    assert.ok(!/^(?:usr\/local\/lib\/node_modules\/(?:npm|corepack)(?:\/|$)|opt\/yarn[^/]*(?:\/|$)|usr\/local\/bin\/(?:npm|npx|yarn|yarnpkg|corepack)$)/.test(entry.name), "Gestor de paquetes presente en capa final o ancestral");
    if (["0", "7"].includes(entry.type)) assert.ok(!/^var\/(?:lib\/apt\/lists|cache\/apt\/archives)\/.+/.test(entry.name), "Caché APT presente en capa final o ancestral");
    if (profile === "public") for (const marker of markers) assert.ok(!entry.content.includes(marker), "Contenido privado en una capa de imagen");
    const basename = path.posix.basename(entry.name);
    const directory = path.posix.dirname(entry.name);
    if (basename === ".wh..wh..opq") {
      for (const name of merged.keys()) if (name.startsWith(directory + "/")) merged.delete(name);
    } else if (basename.startsWith(".wh.")) {
      const target = path.posix.join(directory, basename.slice(4));
      for (const name of merged.keys()) if (name === target || name.startsWith(target + "/")) merged.delete(name);
    } else merged.set(entry.name, entry);
  }
}
const read = name => {
  const entry = merged.get(`app/${name}`);
  assert.ok(entry, `Archivo requerido ausente: ${name}`);
  return entry.content;
};
const application = JSON.parse(read(".app-build/manifest.json").toString("utf8"));
const ready = JSON.parse(read(".app-build/ready.json").toString("utf8"));
assert.equal(application.profile, profile);
assert.equal(ready.artifactId, application.artifactId);
assert.equal(ready.manifestHash, sha256(read(".app-build/manifest.json")));
assert.equal(ready.nextBuildId, read(".app-next/BUILD_ID").toString("utf8").trim());
const prerender = JSON.parse(read(".app-next/prerender-manifest.json").toString("utf8"));
const projects = Object.keys(prerender.routes).filter(route => route.startsWith("/projects/"));
assert.deepEqual(projects.sort(), (profile === "review" ? candidates() : publishedCandidates()).map(project => `/projects/${project.slug}`).sort());
for (const [name, entry] of merged) {
  if (!name.startsWith("app/") || name === "app/.app-next/cache" || name.startsWith("app/.app-next/cache/")) continue;
  if (!["0", "5", "7"].includes(entry.type)) continue;
  assert.equal(entry.uid, 0, "Propiedad de aplicación distinta de root");
  assert.equal(entry.gid, 0, "Grupo de aplicación distinto de root");
  assert.equal(entry.mode & 0o222, 0, "Código o artefactos escribibles");
}
const nodeUser = merged.get("etc/passwd").content.toString("utf8").split("\n").find(line => line.startsWith("node:"));
assert.equal(nodeUser.split(":")[2], "1000"); assert.equal(nodeUser.split(":")[3], "1000");
assert.ok(merged.get("var/lib/dpkg/status")?.content.length, "Metadatos Debian ausentes: cobertura de scanner incompleta");
const debianVersions = {};
const debianStatus = merged.get("var/lib/dpkg/status").content.toString("utf8");
const expectedDebian = {
  libc6: "2.36-9+deb12u15", "libc-bin": "2.36-9+deb12u15",
  bsdutils: "1:2.38.1-5+deb12u4",
  ...Object.fromEntries(["util-linux", "util-linux-extra", "mount", "libblkid1", "libmount1", "libsmartcols1", "libuuid1"].map(name => [name, "2.38.1-5+deb12u4"])),
  ...Object.fromEntries(["libpam0g", "libpam-modules", "libpam-modules-bin", "libpam-runtime"].map(name => [name, "1.5.2-6+deb12u3"])),
  zlib1g: "1:1.2.13.dfsg-1+deb12u1",
  libzstd1: "1.5.4+dfsg2-5+deb12u1",
  login: "1:4.13.1+dfsg1-0+deb12u1", passwd: "1:4.13.1+dfsg1-0+deb12u1",
};
for (const [name, expected] of Object.entries(expectedDebian)) {
  const paragraph = debianStatus.split(/\n\n/).find(value => value.startsWith(`Package: ${name}\n`));
  debianVersions[name] = paragraph?.match(/^Version: (.+)$/m)?.[1];
  assert.equal(debianVersions[name], expected, `Versión Debian inesperada: ${name}`);
}
// Official slim images can use Node's embedded CA store without a Debian bundle.
// The runtime regression must also verify tls.rootCertificates is nonempty.
assert.ok(merged.get("usr/local/bin/node")?.content.length, "Runtime Node ausente");
const versions = {};
for (const [name, expected] of Object.entries({ next: "16.5.1", react: "19.2.4", "react-dom": "19.2.4", sharp: "0.35.6" })) {
  versions[name] = JSON.parse(read(`node_modules/${name}/package.json`)).version;
  assert.equal(versions[name], expected, `Versión inesperada de ${name}`);
}
const report = {
  profile, configDigest: `sha256:${sha256(configBytes)}`, platform: "linux/amd64", user: "node", uid: 1000, gid: 1000,
  layers: image.Layers.length, inspectedEntries, inspectedBytes, privateMarkersChecked: profile === "public" ? markers.length : 0,
  privateMatches: profile === "public" ? 0 : "expected review content", projectRoutes: projects.length,
  buildId: ready.nextBuildId, artifactId: application.artifactId, provenance: application.provenance,
  entrypoint: imageConfig.config.Entrypoint, rootOwnedReadOnlyApplication: true,
  packageManagersAbsentInAllLayers: true, debianMetadataPresent: true, versions,
  osCaBundlePresent: Boolean(merged.get("etc/ssl/certs/ca-certificates.crt")?.content.length),
  debianVersions, aptCachesAbsentInAllLayers: true,
};
const reportPath = path.resolve(path.dirname(archive), `${profile}-inspection.json`);
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
