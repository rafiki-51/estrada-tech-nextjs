import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { resolveConfig } from "../scripts/app-config.mjs";
import { assertPublicationInventory, loadCandidates, publishedProjects } from "../scripts/project-content.mjs";
import { localReview, production } from "./config-fixtures.mjs";

const nodeRequire = createRequire(import.meta.url);
const repoRoot = process.cwd();
const inventory = loadCandidates(repoRoot);

// Real TypeScript sources in an isolated context; @build/content gets what app.mjs writes for the profile.
function sourceLoader(appConfig, projects) {
  const cache = new Map();
  function load(filename) {
    if (cache.has(filename)) return cache.get(filename).exports;
    const record = { exports: {} };
    cache.set(filename, record);
    const source = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX },
    }).outputText;
    function requireSource(name) {
      if (name === "server-only") return {};
      if (name === "@/lib/app-config") return { appConfig };
      if (name === "@build/content") return { projects };
      if (name === "next/link") return { default: function LinkStub({ children, ...props }) { return React.createElement("a", props, children); } };
      if (name === "next/image") return { default: function ImageStub(props) { return React.createElement("img", props); } };
      if (name === "next/navigation") return { notFound() { throw new Error("NEXT_HTTP_ERROR_FALLBACK;404"); }, usePathname: () => "/", useSearchParams: () => new URLSearchParams() };
      // CSS modules are stubbed only so components render. Without esModuleInterop, `styles.x`
      // compiles to `module.default.x`: the default export is the proxy itself, so `styles.x` is "x".
      // It must not be a string: `"default".link` is String.prototype.link, a function, and React
      // warned about an invalid className on <a>. Assertions use data-* markers, never classes.
      if (name.endsWith(".css")) { const styles = new Proxy({}, { get: (_, key) => key === "__esModule" ? false : key === "default" ? styles : String(key) }); return styles; }
      if (!name.startsWith("@/") && !name.startsWith(".")) return nodeRequire(name);
      const base = name.startsWith("@/") ? path.resolve(repoRoot, "src", name.slice(2)) : path.resolve(path.dirname(filename), name);
      const target = [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")].find(candidate => fs.existsSync(candidate) && fs.statSync(candidate).isFile());
      assert.ok(target, `Missing source module: ${name}`);
      return load(target);
    }
    vm.runInNewContext(source, { module: record, exports: record.exports, require: requireSource, URL, URLSearchParams });
    return record.exports;
  }
  return relative => load(path.resolve(repoRoot, relative));
}

const publicLoad = sourceLoader(resolveConfig(production), publishedProjects(inventory));
const reviewLoad = sourceLoader(resolveConfig(localReview), assertPublicationInventory(inventory));
const render = (load, file, name, props = {}) => renderToStaticMarkup(React.createElement(load(file)[name], props));
const order = (html, names) => names.map(name => html.indexOf(`>${name}</h3>`));
// Stable semantic markers rendered by the components (independent of CSS class names).
const featuredLayouts = html => [...html.matchAll(/data-featured-layout="([^"]*)"/g)].map(match => match[1]);
const cardLayouts = html => [...html.matchAll(/data-card-layout="([^"]*)"/g)].map(match => match[1]);
function relatedServices(html) {
  const start = html.indexOf("data-related-services");
  if (start < 0) return [];
  const list = html.slice(start, html.indexOf("</ul>", start));
  return [...list.matchAll(/<a href="\/services\/[^"]+"[^>]*>([^<]+)<\/a>/g)].map(match => match[1]);
}

test("the PUBLIC catalog lists the approved projects in the approved order; REVIEW keeps the inventory order", () => {
  const expected = ["estrada-engineering", "containerized-applications-lab", "integracion-analisis-datos", "invitaciones-digitales"];
  assert.deepEqual(publicLoad("src/lib/projects.ts").getVisibleProjects().map(project => project.slug), expected);
  assert.deepEqual(reviewLoad("src/lib/projects.ts").getVisibleProjects().map(project => project.slug), inventory.map(project => project.slug));
  // The rendered "Todos" view follows the same order.
  const html = render(publicLoad, "src/components/projects/PortfolioPage.tsx", "PortfolioPage");
  const catalog = html.slice(html.indexOf('id="catalogo"'));
  const names = expected.map(slug => inventory.find(project => project.slug === slug).name);
  const positions = order(catalog, names);
  assert.ok(positions.every(position => position >= 0), "todas las tarjetas en el catálogo");
  assert.deepEqual([...positions].sort((a, b) => a - b), positions, "orden del catálogo");
});

test("cards never show the subtitle; the detail page does", () => {
  const withSubtitle = inventory.filter(project => project.subtitle);
  assert.ok(withSubtitle.some(project => project.slug === "estrada-engineering"));
  const { toProjectCard } = reviewLoad("src/lib/projects.ts");
  for (const project of inventory) assert.ok(!("subtitle" in toProjectCard(project)), `${project.slug}: subtitle en la tarjeta`);
  // Home, featured block and catalog, in both profiles.
  for (const load of [publicLoad, reviewLoad]) {
    const pages = [render(load, "src/components/home/FeaturedProjectsSection.tsx", "FeaturedProjectsSection"), render(load, "src/components/projects/PortfolioPage.tsx", "PortfolioPage")];
    for (const html of pages) for (const project of withSubtitle) assert.ok(!html.includes(project.subtitle), `${project.slug}: "${project.subtitle}"`);
  }
  const estrada = inventory.find(project => project.slug === "estrada-engineering");
  const detail = render(publicLoad, "src/components/projects/ProjectDetail.tsx", "ProjectDetail", { project: estrada });
  assert.ok(detail.includes(estrada.subtitle));
});

test("a single featured project uses the full-width horizontal card; two or more keep the grid", () => {
  const lead = "Un caso real de cómo diseñamos infraestructura segura en la nube, con identidades de mínimo privilegio y controles automáticos.";
  // PUBLIC: Estrada alone, on the home page and on /projects.
  const home = render(publicLoad, "src/components/home/FeaturedProjectsSection.tsx", "FeaturedProjectsSection");
  const portfolio = render(publicLoad, "src/components/projects/PortfolioPage.tsx", "PortfolioPage");
  const featuredBlock = portfolio.slice(portfolio.indexOf('id="featured-projects-title"'), portfolio.indexOf('id="catalogo"'));
  for (const html of [home, featuredBlock]) {
    assert.ok(html.includes(lead));
    assert.deepEqual(featuredLayouts(html), ["single"]);
    assert.deepEqual(cardLayouts(html), ["wide"]);
  }
  assert.ok(featuredBlock.includes("Caso destacado.<br/><span>Ingeniería en práctica.</span>"));
  // The catalog never uses the horizontal card.
  const catalog = cardLayouts(portfolio.slice(portfolio.indexOf('id="catalogo"')));
  assert.equal(catalog.length, 4);
  assert.ok(catalog.every(layout => layout === "standard"));
  // REVIEW: two featured projects keep the existing grids, with standard cards only.
  const reviewHome = render(reviewLoad, "src/components/home/FeaturedProjectsSection.tsx", "FeaturedProjectsSection");
  const reviewPortfolio = render(reviewLoad, "src/components/projects/PortfolioPage.tsx", "PortfolioPage");
  const reviewFeatured = reviewPortfolio.slice(reviewPortfolio.indexOf('id="featured-projects-title"'), reviewPortfolio.indexOf('id="catalogo"'));
  for (const html of [reviewHome, reviewFeatured]) {
    assert.deepEqual(featuredLayouts(html), ["grid"]);
    assert.deepEqual(cardLayouts(html), ["standard", "standard"]);
  }
  assert.ok(!cardLayouts(reviewPortfolio).includes("wide"));
});

test("portfolio copy is the approved one and no longer promises management or enterprise systems", () => {
  const portfolio = render(publicLoad, "src/components/projects/PortfolioPage.tsx", "PortfolioPage");
  assert.ok(portfolio.includes("Explora proyectos propios, académicos y laboratorios técnicos en infraestructura cloud, seguridad, datos y desarrollo de software."));
  assert.ok(portfolio.includes("Proyectos propios, académicos y laboratorios, organizados por el tipo de necesidad que abordan."));
  const home = render(publicLoad, "src/components/home/FeaturedProjectsSection.tsx", "FeaturedProjectsSection");
  for (const html of [portfolio, home]) assert.doesNotMatch(html, /sistemas empresariales|distintos sectores|sistemas de gestión/i);
});

test("related services use their Spanish name, in the order of relatedServiceIds", () => {
  const { services } = publicLoad("src/content/services.ts");
  const { getEnabledServicePages } = publicLoad("src/content/service-pages/index.ts");
  // The Spanish name is the one each service page uses in its <title>.
  for (const { service, content } of getEnabledServicePages()) {
    assert.ok(service.spanishName && content.seo.title.startsWith(service.spanishName), `${service.id}: "${service.spanishName}" / "${content.seo.title}"`);
  }
  const estrada = inventory.find(project => project.slug === "estrada-engineering");
  assert.deepEqual(relatedServices(render(publicLoad, "src/components/projects/ProjectDetail.tsx", "ProjectDetail", { project: estrada })), ["Ciberseguridad", "Soluciones cloud", "Desarrollo de software"]);
  for (const project of inventory) {
    const names = relatedServices(render(reviewLoad, "src/components/projects/ProjectDetail.tsx", "ProjectDetail", { project }));
    assert.ok(names.length > 0, `${project.slug}: lista de servicios relacionados`);
    const expected = project.relatedServiceIds.map(id => services.find(service => service.id === id).spanishName);
    assert.deepEqual(names, expected, project.slug);
    for (const service of services) assert.ok(!names.includes(service.name), `${project.slug}: ${service.name}`);
  }
});
