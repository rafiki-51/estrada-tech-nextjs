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
import { production } from "./config-fixtures.mjs";

const nodeRequire = createRequire(import.meta.url);
const repoRoot = process.cwd();

// Same isolated-source approach as the other suites: the real TypeScript sources, stubbed Next modules.
function sourceLoader(appConfig) {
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
      if (name === "@build/content") return { projects: [] };
      if (name === "next/link") return { default: function LinkStub({ children, ...props }) { return React.createElement("a", props, children); } };
      if (name === "next/image") return { default: function ImageStub(props) { return React.createElement("img", props); } };
      if (name === "next/navigation") return { notFound() { throw new Error("NEXT_HTTP_ERROR_FALLBACK;404"); }, usePathname: () => "/", useSearchParams: () => new URLSearchParams() };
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

const load = sourceLoader(resolveConfig(production));
const { services } = load("src/content/services.ts");
const englishNames = services.map(service => service.name);
// Text and attributes (aria-labels, mailto subjects) as the visitor or a screen reader gets them.
// %20 and %26 cover the mailto subject, which URL-encodes spaces and ampersands.
const visible = html => html.replace(/&amp;/g, "&").replace(/%20/g, " ").replace(/%26/g, "&").replace(/\s+/g, " ");
function assertSpanishOnly(html, where) {
  const text = visible(html);
  for (const name of englishNames) assert.ok(!text.includes(name), `${where}: shows the English name "${name}"`);
}

test("the services keep distinct English names and Spanish names", () => {
  assert.equal(englishNames.length, 6);
  for (const service of services) {
    assert.ok(service.spanishName && service.spanishName !== service.name, service.slug);
  }
});

test("the home page shows the Spanish service names and none of the English ones", () => {
  const html = renderToStaticMarkup(React.createElement(load("src/app/page.tsx").default));
  assertSpanishOnly(html, "home");
  for (const service of services) assert.ok(visible(html).includes(service.spanishName), `home: ${service.spanishName}`);
});

test("every service page shows the Spanish name and none of the English ones", () => {
  const { getEnabledServicePages } = load("src/content/service-pages/index.ts");
  const { ServicePage } = load("src/components/services/ServicePage.tsx");
  const pages = getEnabledServicePages();
  assert.ok(pages.length > 0);
  for (const { service, content } of pages) {
    const html = renderToStaticMarkup(React.createElement(ServicePage, { service, content }));
    assertSpanishOnly(html, `/services/${service.slug}`);
    assert.ok(visible(html).includes(service.spanishName), `/services/${service.slug}: ${service.spanishName}`);
  }
});

test("the About page shows the Spanish pillar names and none of the English ones", () => {
  const html = renderToStaticMarkup(React.createElement(load("src/components/about/CorporateAbout.tsx").CorporateAbout));
  assertSpanishOnly(html, "/about");
  for (const service of services.filter(item => item.detailPageEnabled)) assert.ok(visible(html).includes(service.spanishName), `about: ${service.spanishName}`);
});

test("the CTA of every blog category names the Spanish service and none of the English ones", () => {
  const { BlogArticle } = load("src/components/blog/BlogArticle.tsx");
  const { blogCategories, blogCategoryIds } = load("src/lib/blog/categories.ts");
  for (const id of blogCategoryIds) {
    const post = {
      slug: "prueba", title: "Título de prueba: con acento", description: "Descripción de prueba.", category: id, status: "published",
      publishedAt: "2026-05-01", readingMinutes: 1, abstractEn: "English abstract.", document: { toc: [], blocks: [] },
    };
    const html = renderToStaticMarkup(React.createElement(BlogArticle, { post, related: [], jsonLd: [] }));
    assertSpanishOnly(html, `blog CTA ${id}`);
    const service = services.find(item => item.slug === blogCategories[id].serviceSlug);
    assert.ok(visible(html).includes(`Conoce nuestro servicio de ${service.spanishName} →`), id);
  }
});
