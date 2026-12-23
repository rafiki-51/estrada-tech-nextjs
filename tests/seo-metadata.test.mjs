import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import React from "react";
import ts from "typescript";
import { resolveConfig } from "../scripts/app-config.mjs";
import { assertPublicationInventory, draftProjects, loadCandidates, publishedProjects } from "../scripts/project-content.mjs";
import { localReview, production } from "./config-fixtures.mjs";

const nodeRequire = createRequire(import.meta.url);
const repoRoot = process.cwd();
const notFoundError = new Error("NEXT_HTTP_ERROR_FALLBACK;404");
const plain = value => JSON.parse(JSON.stringify(value));
const suffix = " | Estrada Engineering";

// Loads the real TypeScript sources in an isolated context (same approach as privacy.test.mjs).
// @build/content receives what app.mjs writes for the profile: the published subset in PUBLIC.
function sourceLoader(appConfig, projects = []) {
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


const inventory = loadCandidates(repoRoot);
const publicLoad = sourceLoader(resolveConfig(production), publishedProjects(inventory));
const reviewLoad = sourceLoader(resolveConfig(localReview), assertPublicationInventory(inventory));

// Final <title> as the browser sees it: root layout template "%s | Estrada Engineering" applies to plain strings only.
const finalTitle = title => (typeof title === "string" ? `${title}${suffix}` : title.absolute);
const socialTitle = (metadata, key) => plain(metadata[key]).title;

const serviceSlugs = fs.readdirSync(path.join(repoRoot, "src/content/service-pages")).filter(name => name.endsWith(".ts") && name !== "index.ts").map(name => name.slice(0, -3));

async function publicRoutes(load) {
  const routes = {
    "/": load("src/app/page.tsx").metadata,
    "/about": load("src/app/about/page.tsx").metadata,
    "/contact": load("src/app/contact/page.tsx").metadata,
    "/projects": load("src/app/projects/page.tsx").metadata,
    "/blog": load("src/app/blog/page.tsx").generateMetadata(),
  };
  for (const slug of serviceSlugs) routes[`/services/${slug}`] = await load("src/app/services/[slug]/page.tsx").generateMetadata({ params: Promise.resolve({ slug }) });
  return routes;
}

const articleTitles = () => {
  const { splitFrontmatter, parseFrontmatter } = publicLoad("src/lib/blog/frontmatter.ts");
  const dir = path.join(repoRoot, "src/content/blog");
  return fs.readdirSync(dir).filter(name => name.endsWith(".md")).map(name => {
    const fields = parseFrontmatter(splitFrontmatter(fs.readFileSync(path.join(dir, name), "utf8"), name).fields, name);
    return { name, title: fields.title, seoTitle: fields.seoTitle };
  });
};

test("approved titles and descriptions are exact", async () => {
  const routes = await publicRoutes(publicLoad);
  assert.equal(finalTitle(routes["/"].title), "Estrada Engineering | Software, cloud, IA y ciberseguridad");
  assert.equal(finalTitle(routes["/about"].title), `Nosotros: ingeniería con criterio${suffix}`);
  assert.equal(finalTitle(routes["/contact"].title), `Contacto: hablemos de tu proyecto${suffix}`);
  assert.equal(finalTitle(routes["/blog"].title), `Blog de tecnología para empresas${suffix}`);
  assert.equal(finalTitle(routes["/services/ai-automation"].title), `IA y automatización para empresas${suffix}`);
  assert.equal(finalTitle(routes["/services/cybersecurity"].title), `Ciberseguridad, IAM y seguridad cloud${suffix}`);
  assert.equal(finalTitle(routes["/services/digital-transformation"].title), `Transformación digital para empresas${suffix}`);
  assert.equal(routes["/"].description, "Ingeniería de software, cloud, inteligencia artificial y ciberseguridad para resolver los retos tecnológicos de tu empresa.");
  assert.equal(routes["/about"].description, "Conoce el propósito, los valores y el enfoque de Estrada Engineering: ingeniería integral de software, cloud, IA y seguridad.");
  assert.equal(routes["/contact"].description, "Cuéntanos qué necesita tu empresa. Contacta a Estrada Engineering por correo corporativo o LinkedIn y definamos el siguiente paso.");
  const portfolio = "Explora proyectos propios, académicos y laboratorios técnicos de Estrada Engineering en infraestructura cloud, seguridad, datos y desarrollo de software.";
  assert.equal(routes["/projects"].description, portfolio);
  assert.ok(portfolio.length <= 155, `/projects description mide ${portfolio.length}`);
  assert.doesNotMatch(portfolio, /sistemas de gestión|sistemas empresariales/i);
});

test("every PUBLIC route title is at most 60 characters, suffix included", async () => {
  for (const [route, metadata] of Object.entries(await publicRoutes(publicLoad))) {
    const title = finalTitle(metadata.title);
    assert.ok(title.length <= 60, `${route}: "${title}" mide ${title.length}`);
  }
  // Articles: the effective <title> (seoTitle, else title) carries no site suffix.
  for (const { name, title, seoTitle } of articleTitles()) {
    const effective = seoTitle ?? title;
    assert.ok(effective.length <= 60, `${name}: "${effective}" mide ${effective.length}`);
  }
});

test("published project pages use their own SEO title (60 characters at most, suffix included) and description", async () => {
  const page = publicLoad("src/app/projects/[slug]/page.tsx");
  const published = publishedProjects(inventory);
  assert.equal(published.length, 4);
  assert.deepEqual(plain(page.generateStaticParams()).map(param => param.slug).sort(), published.map(project => project.slug).sort());
  const expected = {
    "estrada-engineering": "Estrada Engineering: seguridad e infraestructura cloud",
    "containerized-applications-lab": `Laboratorio de Docker y Kubernetes${suffix}`,
    "integracion-analisis-datos": `Integración de datos con Oracle${suffix}`,
    "invitaciones-digitales": `Invitaciones digitales y asistencia${suffix}`,
  };
  for (const project of published) {
    assert.ok(project.seo?.title && project.seo?.description, `${project.slug}: seo.title y seo.description`);
    const metadata = await page.generateMetadata({ params: Promise.resolve({ slug: project.slug }) });
    const title = finalTitle(metadata.title);
    assert.equal(title, expected[project.slug]);
    assert.ok(title.length <= 60, `${project.slug}: "${title}" mide ${title.length}`);
    assert.equal(metadata.description, project.seo.description);
    for (const key of ["openGraph", "twitter"]) {
      assert.equal(socialTitle(metadata, key), title, `${project.slug}: ${key}.title`);
      assert.equal(plain(metadata[key]).description, project.seo.description, `${project.slug}: ${key}.description`);
    }
    for (const text of strings(plain(metadata))) assert.doesNotMatch(text, voseoPattern, `${project.slug}: "${text}"`);
  }
  // Drafts have no PUBLIC page, so they have no PUBLIC metadata either.
  for (const project of draftProjects(inventory)) {
    await assert.rejects(page.generateMetadata({ params: Promise.resolve({ slug: project.slug }) }), error => error === notFoundError, project.slug);
  }
});

test("Open Graph and Twitter repeat the page title and description on every PUBLIC route", async () => {
  for (const [route, metadata] of Object.entries(await publicRoutes(publicLoad))) {
    const title = finalTitle(metadata.title);
    for (const key of ["openGraph", "twitter"]) {
      assert.equal(socialTitle(metadata, key), title, `${route}: ${key}.title`);
      assert.equal(plain(metadata[key]).description, metadata.description, `${route}: ${key}.description`);
    }
  }
});

test("article <title>, og:title and twitter:title use seoTitle when present, without the site suffix", async () => {
  const review = reviewLoad("src/app/blog/[slug]/page.tsx");
  const { blogPostMetadata } = reviewLoad("src/lib/blog/seo.ts");
  const ia = await review.generateMetadata({ params: Promise.resolve({ slug: "ia-en-las-empresas" }) });
  const expected = "IA en las empresas: de la experimentación al valor real";
  assert.deepEqual(plain(ia.title), { absolute: expected });
  assert.equal(socialTitle(ia, "openGraph"), expected);
  assert.equal(socialTitle(ia, "twitter"), expected);
  const iam = await review.generateMetadata({ params: Promise.resolve({ slug: "iam-explicado-simple" }) });
  const iamTitle = articleTitles().find(article => article.name === "iam-explicado-simple.md");
  const iamSeoTitle = "¿Qué es IAM? Identidades, accesos y privilegios";
  assert.equal(iamSeoTitle.length, 47);
  assert.equal(iamTitle.seoTitle, iamSeoTitle);
  assert.deepEqual(plain(iam.title), { absolute: iamSeoTitle });
  assert.equal(socialTitle(iam, "openGraph"), iamSeoTitle);
  assert.equal(socialTitle(iam, "twitter"), iamSeoTitle);
  assert.equal(typeof blogPostMetadata, "function");
});

// Closed list of Rioplatense/voseo forms. Unicode-aware boundaries (\b fails on accented letters).
const voseo = ["explorá", "conocé", "contactá", "contanos", "escribinos", "podés", "querés", "tenés", "sabés", "necesitás", "mirá", "descubrí", "hablá", "pedí", "vos", "sos"];
const voseoPattern = new RegExp(`(?<![\\p{L}\\p{N}])(?:${voseo.join("|")})(?![\\p{L}\\p{N}])`, "iu");

function strings(value, found = []) {
  if (typeof value === "string") found.push(value);
  else if (value && typeof value === "object") for (const item of Object.values(value)) strings(item, found);
  return found;
}

test("no Spanish metadata field contains voseo", async () => {
  // PUBLIC routes are evaluated in PUBLIC; draft-only routes (articles, /privacy) only exist in REVIEW.
  const routes = { ...(await publicRoutes(publicLoad)) };
  for (const [route, metadata] of Object.entries({ ...(await publicRoutes(reviewLoad)) })) routes[`review ${route}`] = metadata;
  routes["review /privacy"] = reviewLoad("src/app/privacy/page.tsx").generateMetadata();
  for (const slug of ["iam-explicado-simple", "ia-en-las-empresas"]) {
    routes[`review /blog/${slug}`] = await reviewLoad("src/app/blog/[slug]/page.tsx").generateMetadata({ params: Promise.resolve({ slug }) });
  }
  for (const [route, metadata] of Object.entries(routes)) {
    const texts = strings(plain(metadata));
    assert.ok(texts.length > 0, route);
    for (const text of texts) assert.doesNotMatch(text, voseoPattern, `${route}: "${text}"`);
  }
  assert.match("Explorá nuestros servicios", voseoPattern);
  assert.doesNotMatch("Explora el portafolio y contacta al equipo", voseoPattern);
});

// ---------- Contrast of the primary button ----------

const luminance = hex => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => { const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };

test("primary button keeps white text at 4.5:1 or better in every state, from one shared token", () => {
  const css = fs.readFileSync(path.join(repoRoot, "src/app/globals.css"), "utf8");
  const token = name => css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`))?.[1];
  for (const name of ["button-primary", "button-primary-hover", "button-primary-active"]) {
    assert.ok(token(name), `falta el token --${name}`);
    assert.ok(contrast("#ffffff", token(name)) >= 4.5, `--${name} ${token(name)}: ${contrast("#ffffff", token(name)).toFixed(2)}:1`);
  }
  assert.ok(contrast("#ffffff", token("button-primary")) >= 5, "objetivo ≥ 5:1 en reposo");
  assert.match(css, /\.button-primary \{[^}]*background: var\(--button-primary\)/);
  assert.match(css, /\.button-primary:hover \{[^}]*var\(--button-primary-hover\)/);
  assert.match(css, /\.button-primary:active \{[^}]*var\(--button-primary-active\)/);
  // No stylesheet may bring back the old low-contrast fills or per-page overrides.
  const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? walk(path.join(dir, entry.name)) : [path.join(dir, entry.name)]);
  for (const file of walk(path.join(repoRoot, "src")).filter(name => name.endsWith(".css"))) {
    const text = fs.readFileSync(file, "utf8");
    assert.doesNotMatch(text, /#2673e8/i, `${file}: #2673e8 (4,47:1)`);
    // Only rules whose SELECTOR mentions .button-primary (custom-property declarations in :root are not rules about it).
    for (const [, selector, block] of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (!/\.button-primary/.test(selector)) continue;
      assert.doesNotMatch(block, /(?:^|;)\s*(?:background(?:-color)?)\s*:\s*#/i, `${file}: override literal de color en "${selector.trim()}"`);
    }
  }
});
