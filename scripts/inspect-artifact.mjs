import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { inspectRuntimeArtifact, walkFiles } from "./inspect-runtime-artifact.mjs";
import { draftProjects, publishedProjects } from "./project-content.mjs";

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
// Both selectors repeat the cross-check against the approved list.
export function draftCandidates() { return draftProjects(candidates()); }
export function publishedCandidates() { return publishedProjects(candidates()); }

// Long descriptive texts of a record: enough to identify it, too specific to appear by chance.
function descriptiveTexts(project) {
  const details = project.details ?? {};
  return [project.summary, details.context, details.solution, details.need, details.scope, details.experience, details.value, ...(details.modules ?? []).map(module => module.description)]
    .filter(text => typeof text === "string" && text.length > 40);
}
function allStrings(value, found = []) {
  if (typeof value === "string") found.push(value);
  else if (value && typeof value === "object") for (const item of Object.values(value)) allStrings(item, found);
  return found;
}
// Private markers: texts of the drafts and of the archived records. A text that also belongs
// to a published record is public by definition and is not a marker (no false positives).
export function forbiddenText() {
  const published = allStrings(publishedCandidates());
  const records = [...draftCandidates(), ...privateInventory("src/content/projects.ts", "archivedProjects")];
  return [...new Set(records.flatMap(descriptiveTexts))].filter(marker => !published.some(text => text.includes(marker)));
}
// Texts that must be present in PUBLIC: the summary of every published project.
export function publishedText() {
  return publishedCandidates().map(project => ({ slug: project.slug, marker: project.summary }));
}
// Texts proper to the given archived projects (name plus long descriptive texts). Scoped by slug
// because archivedProjects also lists projects that are legitimately shown in REVIEW.
export function archivedProjectText(slugs) {
  const records = privateInventory("src/content/projects.ts", "archivedProjects").filter(project => slugs.includes(project.slug));
  assert.deepEqual(records.map(project => project.slug).sort(), [...slugs].sort(), "archived project missing from the inventory");
  return [...new Set(records.flatMap(project => [project.name, ...[project.summary, project.details?.context, project.details?.solution].filter(text => text && text.length > 40)]))];
}
const contains = (text, marker) => text.includes(marker) || text.includes(JSON.stringify(marker).slice(1, -1));
export function assertPublicText(text, label) {
  for (const marker of forbiddenText()) assert.ok(!contains(text, marker), `Texto privado en ${label}`);
}
export function inspectArtifact() {
  const result = inspectRuntimeArtifact();
  if (result.profile === "public") {
    const files = [...walkFiles(".app-next/server"), ...walkFiles(".app-next/static"), ...walkFiles(".app-next/standalone")];
    const markers = forbiddenText();
    const expected = publishedText();
    const found = new Set();
    for (const filename of files) {
      const text = fs.readFileSync(filename, "utf8");
      for (const marker of markers) assert.ok(!contains(text, marker), `Texto privado en ${filename}`);
      for (const { slug, marker } of expected) if (contains(text, marker)) found.add(slug);
    }
    for (const { slug } of expected) assert.ok(found.has(slug), `Falta el texto publicado de ${slug} en el artefacto PUBLIC`);
  }
  return { ...result, detailRoutes: result.detailRoutes.length };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) console.log(JSON.stringify(inspectArtifact(), null, 2));
