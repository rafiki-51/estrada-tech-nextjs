import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const ts = require("typescript");
function privateInventory(filename, exportName) {
  const record = { exports: {} };
  const source = ts.transpileModule(fs.readFileSync(filename, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  vm.runInNewContext(source, { exports: record.exports, module: record, require: name => {
    if (name === "server-only") return {};
    if (name === "./project-candidates") return { projectCandidates: [] };
    throw new Error("Importación no autorizada en inspección");
  } });
  return JSON.parse(JSON.stringify(record.exports[exportName]));
}
export function candidates() { return privateInventory("src/content/project-candidates.ts", "projectCandidates"); }
export function forbiddenText() {
  const records = [...candidates(), ...privateInventory("src/content/projects.ts", "archivedProjects")];
  return [...new Set(records.flatMap(project => [project.summary, project.details?.context, project.details?.solution]).filter(text => text && text.length > 40))];
}
export function assertPublicText(text, label) {
  for (const marker of forbiddenText()) assert.ok(!text.includes(marker) && !text.includes(JSON.stringify(marker).slice(1, -1)), `Texto privado en ${label}`);
}
function walk(directory) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? walk(path.join(directory, entry.name)) : [path.join(directory, entry.name)]);
}
export function inspectArtifact() {
  const manifest = JSON.parse(fs.readFileSync(".app-build/manifest.json", "utf8"));
  const files = [...walk(".app-next/server"), ...walk(".app-next/static")];
  const counts = { html: 0, rsc: 0, client: 0, server: 0, trace: 0, total: files.length };
  const markers = manifest.profile === "public" ? forbiddenText() : [];
  for (const filename of files) {
    if (filename.endsWith(".html")) counts.html++;
    if (filename.endsWith(".rsc")) counts.rsc++;
    if (filename.startsWith(path.join(".app-next", "static"))) counts.client++;
    else counts.server++;
    const text = fs.readFileSync(filename).toString("utf8");
    if (manifest.profile === "public") {
      for (const marker of markers) assert.ok(!text.includes(marker) && !text.includes(JSON.stringify(marker).slice(1, -1)), `Texto privado en ${filename}`);
      assert.ok(!/project-candidates\.ts|content[\\/]+projects\.ts|archivedProjects|previousProjects/.test(text), `Dependencia privada en ${filename}`);
    }
    if (filename.endsWith(".nft.json")) {
      counts.trace++;
      if (manifest.profile === "public") {
        for (const relative of JSON.parse(text).files) {
          const target = path.resolve(path.dirname(filename), relative);
          assert.ok(!/project-candidates\.ts|content[\\/]+projects\.ts/.test(target), `Archivo privado trazado en ${filename}`);
        }
      }
    }
  }
  const prerender = JSON.parse(fs.readFileSync(".app-next/prerender-manifest.json", "utf8"));
  const detailRoutes = Object.keys(prerender.routes).filter(route => route.startsWith("/projects/"));
  assert.equal(detailRoutes.length, manifest.profile === "review" ? 9 : 0);
  // Root traces are additional to route traces; inspect names before reading any target.
  const rootTraces = fs.readdirSync(".app-next").filter(name => name.endsWith(".nft.json"));
  for (const name of rootTraces) {
    const trace = JSON.parse(fs.readFileSync(path.join(".app-next", name), "utf8"));
    for (const relative of trace.files) {
      assert.ok(!/(?:^|[\\/])(?:\.env[^\\/]*|project-candidates\.ts|PORTAFOLIO[^\\/]*|estradatechsolutions\.com[^\\/]*\.txt)$|content[\\/]+projects\.ts/.test(relative), `Archivo excluido en traza raíz ${name}`);
    }
  }
  return { profile: manifest.profile, appEnv: manifest.appEnv, detailRoutes: detailRoutes.length, ...counts, rootTraces: rootTraces.length };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log(JSON.stringify(inspectArtifact(), null, 2));
