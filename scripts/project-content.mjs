// Portfolio publication rules shared by the build launcher, the container staging,
// the artifact inspections and the tests. Fail-closed: any difference between the
// records marked "published" and the approved list stops the build.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { approvedPublishedSlugs } from "../src/content/project-publication.mjs";

const require = createRequire(import.meta.url);
export const candidatesFile = "src/content/project-candidates.ts";
// Derived, published-only file staged into the PUBLIC container context instead of the inventory.
export const publishedContextFile = "src/content/published-projects.json";
export const expectedCandidates = 9;

export function loadCandidates(root = process.cwd()) {
  const ts = require("typescript");
  const source = ts.transpileModule(fs.readFileSync(path.join(root, candidatesFile), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const record = { exports: {} };
  vm.runInNewContext(source, { exports: record.exports, module: record, require: name => { if (name !== "server-only") throw new Error("Importación editorial no autorizada"); return {}; } });
  return JSON.parse(JSON.stringify(record.exports.projectCandidates));
}

function differences(published, approved) {
  const extra = published.filter(slug => !approved.includes(slug));
  const missing = approved.filter(slug => !published.includes(slug));
  if (extra.length || missing.length) {
    throw new Error(`Publicación distinta de la lista aprobada (src/content/project-publication.mjs). Publicados sin aprobación: ${extra.join(", ") || "ninguno"}. Aprobados sin publicar: ${missing.join(", ") || "ninguno"}.`);
  }
}

// Returns the non-excluded inventory (the REVIEW content) after the cross-check.
export function assertPublicationInventory(candidates, approved = approvedPublishedSlugs) {
  if (new Set(approved).size !== approved.length) throw new Error("La lista aprobada contiene slugs duplicados");
  if (candidates.some(project => project.selection === "excluded" && project.publication === "published")) throw new Error("Un candidato excluido no puede estar publicado");
  const active = candidates.filter(project => project.selection !== "excluded");
  if (active.length !== expectedCandidates) throw new Error(`Inventario de candidatos distinto del autorizado: se esperaban ${expectedCandidates} y hay ${active.length}`);
  if (new Set(active.map(project => project.slug)).size !== active.length) throw new Error("Inventario de candidatos con slugs duplicados");
  const invalid = active.filter(project => !["draft", "published"].includes(project.publication));
  if (invalid.length) throw new Error(`Estado de publicación inválido: ${invalid.map(project => project.slug).join(", ")}`);
  differences(active.filter(project => project.publication === "published").map(project => project.slug), approved);
  return active;
}

// PUBLIC order is the order of the approved list, independent of the inventory order.
function inApprovedOrder(projects, approved) {
  return [...projects].sort((a, b) => approved.indexOf(a.slug) - approved.indexOf(b.slug));
}

export function publishedProjects(candidates, approved = approvedPublishedSlugs) {
  return inApprovedOrder(assertPublicationInventory(candidates, approved).filter(project => project.publication === "published"), approved);
}

export function draftProjects(candidates, approved = approvedPublishedSlugs) {
  return assertPublicationInventory(candidates, approved).filter(project => project.publication !== "published");
}

// Validates the derived file read inside the PUBLIC container, where the inventory is absent.
export function assertPublishedSubset(projects, approved = approvedPublishedSlugs) {
  if (!Array.isArray(projects)) throw new Error("Archivo de proyectos publicados inválido");
  if (projects.some(project => project?.publication !== "published" || project.selection === "excluded")) throw new Error("El archivo de proyectos publicados contiene registros no publicados");
  const slugs = projects.map(project => project.slug);
  if (new Set(slugs).size !== slugs.length) throw new Error("El archivo de proyectos publicados contiene slugs duplicados");
  differences(slugs, approved);
  return inApprovedOrder(projects, approved);
}

export function publishedContextBytes(root = process.cwd()) {
  return Buffer.from(`${JSON.stringify(publishedProjects(loadCandidates(root)), null, 2)}\n`);
}

export function readPublishedContext(root = process.cwd()) {
  return assertPublishedSubset(JSON.parse(fs.readFileSync(path.join(root, publishedContextFile), "utf8")));
}
