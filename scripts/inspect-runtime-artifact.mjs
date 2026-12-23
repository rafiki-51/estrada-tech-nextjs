import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { validateManifest } from "./artifact-validation.mjs";
import { expectedCandidates } from "./project-content.mjs";
import { approvedPublishedSlugs } from "../src/content/project-publication.mjs";

export function walkFiles(directory) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const target = path.join(directory, entry.name);
    if (entry.isSymbolicLink()) throw new Error(`Enlace no admitido en artefacto: ${entry.name}`);
    return entry.isDirectory() ? walkFiles(target) : [target];
  });
}

export function inspectRuntimeArtifact(root = process.cwd(), { standalone = false } = {}) {
  const manifest = validateManifest(JSON.parse(fs.readFileSync(path.join(root, ".app-build/manifest.json"), "utf8")));
  const output = path.join(root, ".app-next");
  const files = [...walkFiles(path.join(output, "server")), ...walkFiles(path.join(output, "static"))];
  const counts = { html: 0, rsc: 0, client: 0, server: 0, trace: 0, total: files.length };
  for (const filename of files) {
    if (filename.endsWith(".html")) counts.html++;
    if (filename.endsWith(".rsc")) counts.rsc++;
    if (filename.startsWith(path.join(output, "static") + path.sep)) counts.client++;
    else counts.server++;
    if (filename.endsWith(".nft.json")) {
      counts.trace++;
      const trace = JSON.parse(fs.readFileSync(filename, "utf8"));
      for (const target of trace.files) assert.ok(!/(?:^|[\\/])(?:\.env[^\\/]*|project-candidates\.ts|PORTAFOLIO[^\\/]*|MIGRACION-GCP\.md|estradatechsolutions\.com[^\\/]*\.txt)$|content[\\/]+projects\.ts/.test(target), "Fuente excluida en traza");
    }
  }
  const prerender = JSON.parse(fs.readFileSync(path.join(output, "prerender-manifest.json"), "utf8"));
  const detailRoutes = Object.keys(prerender.routes).filter(route => route.startsWith("/projects/"));
  if (manifest.profile === "review") assert.equal(detailRoutes.length, expectedCandidates);
  else assert.deepEqual([...detailRoutes].sort(), approvedPublishedSlugs.map(slug => `/projects/${slug}`).sort(), "Rutas de proyecto públicas distintas de la lista aprobada");
  const rootTraces = fs.readdirSync(output).filter(name => name.endsWith(".nft.json"));
  for (const name of rootTraces) {
    for (const target of JSON.parse(fs.readFileSync(path.join(output, name), "utf8")).files) {
      assert.ok(!/(?:^|[\\/])(?:\.env[^\\/]*|project-candidates\.ts|PORTAFOLIO[^\\/]*|MIGRACION-GCP\.md|estradatechsolutions\.com[^\\/]*\.txt)$|content[\\/]+projects\.ts/.test(target), "Archivo excluido en traza raíz");
    }
  }
  if (standalone) {
    assert.ok(fs.existsSync(path.join(output, "standalone/server.js")));
    // All of standalone is deployable; inspect it, not just its page chunks.
    for (const filename of walkFiles(path.join(output, "standalone"))) {
      assert.ok(!/(?:^|[\\/])(?:\.env[^\\/]*|project-candidates\.ts|PORTAFOLIO[^\\/]*|MIGRACION-GCP\.md|estradatechsolutions\.com[^\\/]*\.txt)$|content[\\/]+projects\.ts/.test(filename), "Archivo excluido en standalone");
    }
  }
  return { profile: manifest.profile, appEnv: manifest.appEnv, detailRoutes, ...counts, rootTraces: rootTraces.length };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log(JSON.stringify(inspectRuntimeArtifact(), null, 2));
