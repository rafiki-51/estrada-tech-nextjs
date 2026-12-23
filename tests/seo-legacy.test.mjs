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
import { allowedFiles } from "../scripts/container-context.mjs";
import { legacyRedirects } from "../src/lib/legacy-redirects.mjs";
import { localReview, production } from "./config-fixtures.mjs";

const nodeRequire = createRequire(import.meta.url);
const repoRoot = process.cwd();
const notFoundError = new Error("NEXT_HTTP_ERROR_FALLBACK;404");

// Loads the real TypeScript sources in an isolated context (same approach as privacy.test.mjs).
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
      if (name === "next/navigation") return { notFound() { throw notFoundError; }, usePathname: () => "/", useSearchParams: () => new URLSearchParams() };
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

// ---------- Legacy redirects ----------

const approved = [
  ["/blog/google-cloud-kms-conceptos-clave", "/services/cybersecurity"],
  ["/blog/automatizacion-script-a-producto", "/services/ai-automation"],
  ["/blog/marca-personal-ingeniero-cloud", "/professional-profile"],
  ["/projects/academic-system", "/projects"],
  ["/projects/gym-system", "/projects"],
  ["/projects/product-comparator", "/projects"],
];

test("the legacy redirect map is exactly the approved one, all permanent and exact-match", () => {
  assert.equal(legacyRedirects.length, 6);
  assert.deepEqual(legacyRedirects.map(item => [item.source, item.destination]), approved);
  for (const item of legacyRedirects) {
    assert.equal(item.permanent, true, item.source);
    assert.deepEqual(Object.keys(item).sort(), ["destination", "permanent", "source"], "no has/missing conditions");
    for (const value of [item.source, item.destination]) assert.match(value, /^\/[a-z0-9\-/]*$/, "no wildcards or path parameters");
  }
  assert.equal(new Set(legacyRedirects.map(item => item.source)).size, 6, "no duplicate sources");
  assert.ok(Object.isFrozen(legacyRedirects));
});

test("next.config.ts applies the map in every profile", () => {
  const config = fs.readFileSync(path.join(repoRoot, "next.config.ts"), "utf8");
  assert.match(config, /from "\.\/src\/lib\/legacy-redirects\.mjs"/);
  assert.match(config, /\.\.\.legacyRedirects\.map\(/);
  // The existing redirects stay, and nothing makes the new ones conditional on the profile.
  assert.match(config, /\/projects\/event-management-platform/);
  assert.match(config, /\/projects\/amipet/);
  const redirects = config.slice(config.indexOf("async redirects()"), config.indexOf("images:"));
  assert.ok(!/manifest|indexable|profile/.test(redirects));
});

test("there are no redirect chains and no destination is itself a source", () => {
  const sources = new Set(legacyRedirects.map(item => item.source.toLowerCase()));
  for (const item of legacyRedirects) {
    assert.ok(!sources.has(item.destination.toLowerCase()), `${item.source} -> ${item.destination} chains`);
    assert.notEqual(item.source.toLowerCase(), item.destination.toLowerCase());
  }
  const config = fs.readFileSync(path.join(repoRoot, "next.config.ts"), "utf8");
  for (const [, existingSource] of config.matchAll(/source: "([^"]+)"/g)) assert.ok(!legacyRedirects.some(item => item.destination === existingSource), existingSource);
});

test("every destination is a route served in PUBLIC, never a draft or a 404", () => {
  const load = sourceLoader(resolveConfig(production));
  const { staticSitemapPaths } = load("src/lib/sitemap-entries.ts");
  const { getEnabledServicePages } = load("src/content/service-pages/index.ts");
  const served = new Set([...staticSitemapPaths, ...getEnabledServicePages().map(({ service }) => `/services/${service.slug}`)]);
  for (const item of legacyRedirects) {
    assert.ok(served.has(item.destination), `${item.destination} is not a PUBLIC route`);
    if (!item.destination.startsWith("/services/")) assert.ok(fs.existsSync(path.join(repoRoot, "src/app", item.destination, "page.tsx")), item.destination);
  }
  // The professional profile is not gated by the REVIEW-only privacy availability.
  assert.ok(!fs.readFileSync(path.join(repoRoot, "src/app/professional-profile/page.tsx"), "utf8").includes("notFound"));
});

test("no redirect source collides with a route that is kept", () => {
  const load = sourceLoader(resolveConfig(localReview));
  const { staticSitemapPaths } = load("src/lib/sitemap-entries.ts");
  const { getEnabledServicePages } = load("src/content/service-pages/index.ts");
  const { projectCandidates } = load("src/content/project-candidates.ts");
  const blogSlugs = fs.readdirSync(path.join(repoRoot, "src/content/blog")).filter(name => name.endsWith(".md")).map(name => name.slice(0, -3));
  const kept = new Set([
    ...staticSitemapPaths, "/blog", "/privacy",
    ...getEnabledServicePages().map(({ service }) => `/services/${service.slug}`),
    ...projectCandidates.map(project => `/projects/${project.slug}`),
    ...blogSlugs.map(slug => `/blog/${slug}`),
    "/blog/iam-explicado-simple", "/projects/rafapet", "/projects/invitaciones-digitales",
  ].map(route => route.toLowerCase()));
  assert.ok(kept.has("/blog/iam-explicado-simple") && blogSlugs.includes("iam-explicado-simple"));
  for (const item of legacyRedirects) assert.ok(!kept.has(item.source.toLowerCase()), `${item.source} is a kept route`);
  // The three archived projects are never candidates, so no profile serves them.
  for (const slug of ["academic-system", "gym-system", "product-comparator"]) assert.ok(!projectCandidates.some(project => project.slug === slug), slug);
});

// ---------- Organization and WebSite JSON-LD ----------

const scripts = html => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(match => match[1]);

test("the home page emits Organization and WebSite with absolute URLs and safe escaping", () => {
  for (const env of [production, localReview]) {
    const config = resolveConfig(env);
    const load = sourceLoader(config);
    const html = renderToStaticMarkup(React.createElement(load("src/app/page.tsx").default));
    const raw = scripts(html);
    assert.equal(raw.length, 2, config.profile);
    for (const text of raw) assert.ok(!/[<>&]/.test(text), "payload is escaped");
    const [organization, website] = raw.map(text => JSON.parse(text));
    const origin = config.origin;
    assert.deepEqual(organization, {
      "@context": "https://schema.org", "@type": "Organization", "@id": `${origin}/#organization`,
      name: "Estrada Engineering", url: `${origin}/`,
      logo: { "@type": "ImageObject", url: `${origin}/logo-512.png`, width: 512, height: 512 },
      sameAs: ["https://www.linkedin.com/in/rafael-estrada-54326213/"],
    });
    assert.deepEqual(website, { "@context": "https://schema.org", "@type": "WebSite", name: "Estrada Engineering", url: `${origin}/`, inLanguage: "es" });
    for (const forbidden of ["email", "telephone", "address", "potentialAction"]) assert.ok(!(forbidden in organization) && !(forbidden in website), forbidden);
    // The footer's LinkedIn and the structured data come from the same source.
    assert.ok(renderToStaticMarkup(React.createElement(load("src/components/layout/SiteFooter.tsx").SiteFooter)).includes(organization.sameAs[0]));
  }
});

test("only the home page declares the Organization as the main entity; the blog publisher references it", async () => {
  const files = [];
  (function walk(directory) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const name = path.join(directory, entry.name);
      if (entry.isDirectory()) walk(name); else if (/\.tsx?$/.test(entry.name)) files.push(name);
    }
  })(path.join(repoRoot, "src"));
  const users = files.filter(file => /organizationJsonLd\(/.test(fs.readFileSync(file, "utf8")) && !file.endsWith("organization-seo.ts")).map(file => path.relative(repoRoot, file).replaceAll("\\", "/"));
  assert.deepEqual(users, ["src/app/page.tsx"]);
  // Rendered blog pages: the top-level entities are BlogPosting and BreadcrumbList only.
  const config = resolveConfig(localReview);
  const load = sourceLoader(config);
  const page = load("src/app/blog/[slug]/page.tsx");
  const html = renderToStaticMarkup(await page.default({ params: Promise.resolve({ slug: "iam-explicado-simple" }) }));
  const entities = scripts(html).map(text => JSON.parse(text));
  assert.deepEqual(entities.map(entity => entity["@type"]), ["BlogPosting", "BreadcrumbList"]);
  const organization = load("src/lib/organization-seo.ts");
  const siteUrl = load("src/lib/site-metadata.ts").siteUrl;
  assert.equal(entities[0].publisher["@id"], organization.organizationId(siteUrl));
  assert.equal(entities[0].publisher.name, "Estrada Engineering");
  assert.equal(entities[0].publisher.logo.url, `${config.origin}/logo-512.png`);
  assert.equal(renderToStaticMarkup(load("src/app/blog/page.tsx").default()).includes("application/ld+json"), false);
});

test("container inventory includes the moved and new SEO files and drops the old JsonLd path", () => {
  for (const profile of ["public", "review"]) {
    const files = allowedFiles(profile);
    for (const file of ["src/components/JsonLd.tsx", "src/lib/json-ld.ts", "src/lib/organization-seo.ts", "src/lib/legacy-redirects.mjs"]) {
      assert.ok(files.includes(file), `${profile}: ${file}`);
      assert.ok(fs.existsSync(path.join(repoRoot, file)), file);
    }
    assert.ok(!files.includes("src/components/blog/JsonLd.tsx"));
    assert.ok(!fs.existsSync(path.join(repoRoot, "src/components/blog/JsonLd.tsx")));
  }
});
