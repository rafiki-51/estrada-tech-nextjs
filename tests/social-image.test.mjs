import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import React from "react";
import ts from "typescript";
import { resolveConfig } from "../scripts/app-config.mjs";
import { allowedFiles } from "../scripts/container-context.mjs";
import { localReview, production } from "./config-fixtures.mjs";

const nodeRequire = createRequire(import.meta.url);
const repoRoot = process.cwd();
const notFoundError = new Error("NEXT_HTTP_ERROR_FALLBACK;404");
const plain = value => JSON.parse(JSON.stringify(value));
const alt = "Estrada Engineering: ingeniería aplicada a los retos de tu negocio";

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

const pngSize = file => {
  const bytes = fs.readFileSync(path.join(repoRoot, file));
  assert.equal(bytes.subarray(1, 4).toString("latin1"), "PNG", file);
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
};

test("approved assets exist with the expected size and alt text", () => {
  assert.deepEqual(pngSize("src/app/opengraph-image.png"), { width: 1200, height: 630 });
  assert.deepEqual(pngSize("public/logo-512.png"), { width: 512, height: 512 });
  assert.equal(fs.readFileSync(path.join(repoRoot, "src/app/opengraph-image.alt.txt"), "utf8"), alt);
  const social = sourceLoader(resolveConfig(production))("src/lib/social-image.ts");
  assert.equal(social.socialImageAlt, alt, "the metadata constant and the .alt.txt file must agree");
  assert.deepEqual(plain(social.socialImageSize), { width: 1200, height: 630 });
  assert.deepEqual(plain(social.organizationLogoSize), { width: 512, height: 512 });
});

function assertSocialTags(metadata, origin, label) {
  const url = `${origin}/opengraph-image.png`;
  const og = plain(metadata.openGraph);
  assert.deepEqual(og.images, [{ url, width: 1200, height: 630, alt, type: "image/png" }], `${label}: og:image`);
  const tw = plain(metadata.twitter);
  assert.equal(tw.card, "summary_large_image", `${label}: twitter:card`);
  assert.deepEqual(tw.images, [{ url, width: 1200, height: 630, alt }], `${label}: twitter:image`);
  assert.match(og.images[0].url, /^https?:\/\//, "absolute URL");
}

test("every representative route emits an absolute og:image and a large Twitter card", async () => {
  for (const env of [production, localReview]) {
    const config = resolveConfig(env);
    const load = sourceLoader(config);
    const label = config.profile;
    // Root layout: where the file convention image would otherwise be the only source.
    assertSocialTags(load("src/app/layout.tsx").metadata, config.origin, `${label} layout`);
    // Pages that define their own openGraph (which replaces the inherited one).
    assertSocialTags(load("src/app/about/page.tsx").metadata, config.origin, `${label} /about`);
    assertSocialTags(load("src/app/projects/page.tsx").metadata, config.origin, `${label} /projects`);
    assertSocialTags(load("src/app/professional-profile/page.tsx").metadata, config.origin, `${label} /professional-profile`);
    assertSocialTags(load("src/app/en-profile/page.tsx").metadata, config.origin, `${label} /en-profile`);
    assertSocialTags(await load("src/app/services/[slug]/page.tsx").generateMetadata({ params: Promise.resolve({ slug: "cloud-solutions" }) }), config.origin, `${label} /services`);
    assertSocialTags(load("src/app/blog/page.tsx").generateMetadata(), config.origin, `${label} /blog`);
  }
  // The home page defines its own openGraph/twitter (same text as the page) and keeps the shared image.
  const home = sourceLoader(resolveConfig(production))("src/app/page.tsx").metadata;
  assertSocialTags(home, resolveConfig(production).origin, "production /");
  // Draft-only routes are exercised in REVIEW, where they exist.
  const review = sourceLoader(resolveConfig(localReview));
  assertSocialTags(await review("src/app/blog/[slug]/page.tsx").generateMetadata({ params: Promise.resolve({ slug: "iam-explicado-simple" }) }), resolveConfig(localReview).origin, "review article");
  assertSocialTags(review("src/app/privacy/page.tsx").generateMetadata(), resolveConfig(localReview).origin, "review /privacy");
});

test("metadataBase and the image URLs share the origin of site-metadata", () => {
  for (const env of [production, localReview]) {
    const config = resolveConfig(env);
    const load = sourceLoader(config);
    const site = load("src/lib/site-metadata.ts");
    assert.equal(site.metadataBase.href, new URL(site.siteUrl("/")).href);
    assert.equal(load("src/app/layout.tsx").metadata.metadataBase.href, site.metadataBase.href);
    assert.equal(site.metadataBase.origin, config.origin);
    assert.equal(plain(site.openGraphImages)[0].url, site.siteUrl("/opengraph-image.png"));
  }
});

test("no page can silently drop the shared image or fall back to a small Twitter card", () => {
  const files = [];
  (function walk(directory) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const name = path.join(directory, entry.name);
      if (entry.isDirectory()) walk(name); else if (/\.tsx?$/.test(entry.name)) files.push(name);
    }
  })(path.join(repoRoot, "src"));
  for (const file of files) {
    const text = fs.readFileSync(file, "utf8");
    const relative = path.relative(repoRoot, file).replaceAll("\\", "/");
    if (/openGraph\s*:/.test(text)) assert.ok(/openGraphImages|socialImage\(/.test(text) && /twitterImages|socialImage\(/.test(text), `${relative} defines openGraph without the shared images`);
    assert.ok(!/card:\s*"summary"\s*[,}]/.test(text), `${relative} uses the small Twitter card`);
  }
});

test("container inventory includes the social image, its alt text, the logo and the helper", () => {
  for (const profile of ["public", "review"]) {
    const files = allowedFiles(profile);
    for (const file of ["src/app/opengraph-image.png", "src/app/opengraph-image.alt.txt", "public/logo-512.png", "src/lib/social-image.ts"]) {
      assert.ok(files.includes(file), `${profile}: ${file}`);
      assert.ok(fs.existsSync(path.join(repoRoot, file)), file);
    }
  }
});
