import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { inspectRuntimeArtifact, walkFiles } from "./inspect-runtime-artifact.mjs";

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
// Texts proper to the given archived projects (name plus long descriptive texts). Scoped by slug
// because archivedProjects also lists projects that are legitimately shown in REVIEW.
export function archivedProjectText(slugs) {
  const records = privateInventory("src/content/projects.ts", "archivedProjects").filter(project => slugs.includes(project.slug));
  assert.deepEqual(records.map(project => project.slug).sort(), [...slugs].sort(), "archived project missing from the inventory");
  return [...new Set(records.flatMap(project => [project.name, ...[project.summary, project.details?.context, project.details?.solution].filter(text => text && text.length > 40)]))];
}
export function assertPublicText(text, label) {
  for (const marker of forbiddenText()) assert.ok(!text.includes(marker) && !text.includes(JSON.stringify(marker).slice(1, -1)), `Texto privado en ${label}`);
}
export function inspectArtifact() {
  const result = inspectRuntimeArtifact();
  if (result.profile === "public") {
    const files = [...walkFiles(".app-next/server"), ...walkFiles(".app-next/static"), ...walkFiles(".app-next/standalone")];
    const markers = forbiddenText();
    for (const filename of files) {
      const text = fs.readFileSync(filename, "utf8");
      for (const marker of markers) assert.ok(!text.includes(marker) && !text.includes(JSON.stringify(marker).slice(1, -1)), `Texto privado en ${filename}`);
    }
  }
  return { ...result, detailRoutes: result.detailRoutes.length };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log(JSON.stringify(inspectArtifact(), null, 2));
