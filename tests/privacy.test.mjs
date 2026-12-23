import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { resolveConfig } from "../scripts/app-config.mjs";
import { allowedFiles } from "../scripts/container-context.mjs";
import { localReview, localPublic, production } from "./config-fixtures.mjs";

const nodeRequire = createRequire(import.meta.url);
const notFoundError = new Error("NEXT_HTTP_ERROR_FALLBACK;404");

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
      if (name === "next/navigation") return { notFound() { throw notFoundError; }, useSearchParams: () => new URLSearchParams() };
      if (name.endsWith(".css")) { const styles = new Proxy({}, { get: (_, key) => key === "__esModule" ? false : key === "default" ? styles : String(key) }); return styles; }
      if (!name.startsWith("@/") && !name.startsWith(".")) return nodeRequire(name);
      const base = name.startsWith("@/") ? path.resolve("src", name.slice(2)) : path.resolve(path.dirname(filename), name);
      const target = [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")].find(candidate => fs.existsSync(candidate) && fs.statSync(candidate).isFile());
      assert.ok(target, `Missing source module: ${name}`);
      return load(target);
    }
    vm.runInNewContext(source, { module: record, exports: record.exports, require: requireSource, URL, URLSearchParams });
    return record.exports;
  }
  return relative => load(path.resolve(relative));
}
const footer = load => renderToStaticMarkup(React.createElement(load("src/components/layout/SiteFooter.tsx").SiteFooter));

test("privacy draft and its footer link are denied outside REVIEW", async () => {
  const configs = [
    localPublic, production,
    { NODE_ENV: "production", VERCEL: "1", VERCEL_ENV: "preview", VERCEL_URL: "preview.example.com" },
    { NODE_ENV: "production", VERCEL: "1", VERCEL_ENV: "production" },
  ].map(resolveConfig);
  for (const config of [...configs, { ...resolveConfig(localPublic), profile: undefined }, { ...resolveConfig(localPublic), profile: "unknown" }]) {
    const load = sourceLoader(config);
    const page = load("src/app/privacy/page.tsx");
    assert.throws(() => page.generateMetadata(), error => error === notFoundError);
    await assert.rejects(page.default(), error => error === notFoundError);
    assert.ok(!footer(load).includes("/privacy"));
  }
});

test("REVIEW renders the complete, non-indexable draft and its footer link", async () => {
  const cloudReview = { APP_ENV: "dev", APP_BUILD_PROFILE: "review", APP_ORIGIN: "https://dev.example.com", NODE_ENV: "production" };
  for (const env of [localReview, cloudReview]) {
    const load = sourceLoader(resolveConfig(env));
    const page = load("src/app/privacy/page.tsx");
    const metadata = page.generateMetadata();
    assert.equal(metadata.robots.index, false);
    assert.equal(metadata.robots.follow, false);
    assert.equal(metadata.alternates, undefined);
    const html = renderToStaticMarkup(await page.default());
    assert.equal(html.match(/<h1\b/g).length, 1);
    assert.equal(html.match(/<section\b/g).length, 12);
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
    assert.equal(new Set(ids).size, ids.length);
    const anchors = [...html.matchAll(/href="#([^"]+)"/g)].map(match => match[1]);
    assert.equal(anchors.length, 12);
    for (const anchor of anchors) assert.ok(ids.includes(anchor), anchor);
    for (const text of ["Borrador no vigente", "Versión 1.3 — Borrador", "Sin fecha de entrada en vigor", "review-v5", "la eliminación automática no está activada", "mailto:privacy@estradatechsolutions.com"]) assert.ok(html.includes(text), text);
    assert.ok(footer(load).includes('href="/privacy"'));
  }
});

test("sitemap never lists the privacy draft", () => {
  for (const env of [localReview, production]) {
    const entries = sourceLoader(resolveConfig(env))("src/app/sitemap.ts").default();
    assert.equal(entries.length > 0, env === production);
    assert.ok(entries.every(entry => !entry.url.includes("/privacy")));
  }
});

test("container inventory includes every privacy source", () => {
  for (const file of ["src/app/privacy/page.tsx", "src/components/privacy/PrivacyPolicy.tsx", "src/components/privacy/privacy.module.css", "src/content/privacy.ts", "src/lib/privacy/availability.ts"]) {
    assert.ok(allowedFiles("public").includes(file) && allowedFiles("review").includes(file), file);
  }
});

test("the form is available exactly where its policy is", async () => {
  const cloudReview = { APP_ENV: "dev", APP_BUILD_PROFILE: "review", APP_ORIGIN: "https://dev.example.com", NODE_ENV: "production" };
  for (const [env, expected] of [
    [localReview, true], [cloudReview, true], [localPublic, false], [production, false],
    [{ NODE_ENV: "production", VERCEL: "1", VERCEL_ENV: "preview", VERCEL_URL: "preview.example.com" }, false],
    [{ NODE_ENV: "production", VERCEL: "1", VERCEL_ENV: "production" }, false],
  ]) {
    const load = sourceLoader(resolveConfig(env));
    const contact = renderToStaticMarkup(await load("src/app/contact/page.tsx").default());
    const policy = await load("src/app/privacy/page.tsx").default().then(() => true, error => { assert.equal(error, notFoundError); return false; });
    assert.equal(contact.includes('id="contact-consent"'), expected);
    assert.equal(contact.includes('href="/privacy"'), expected);
    assert.equal(policy, expected);
  }
});

// Editorial control. If this fails because the notice or the policy text changed,
// archive the superseded text in docs/privacy-history, raise PRIVACY_NOTICE.version
// and record the new pair here. Never replace the fingerprint of an existing version
// that has already been deployed.
const fingerprints = {
  "review-v2": "5271edf636fdef8b32bef598e47451161d0abe89673a356a051881561f2c51e8",
  "review-v3": "7195fb4a415111a0566f2c6a3e4048180379c303814b0230b5f75c6471e2fc78",
  "review-v4": "dc4d51750d2bd05f93c3ad22aa43cf8628724538f5bfdd91a51e6f7e09995a90",
  "review-v5": "5ed8c0b535f80190c08355f89ece5aa42c2e85331dc16f3e0df16a190a836e6f",
};
const fingerprint = (notice, policy) => createHash("sha256").update(JSON.stringify({ notice, policy })).digest("hex");
test("notice and policy text match the fingerprint recorded for their version", async () => {
  const load = sourceLoader(resolveConfig(localReview));
  const { PRIVACY_NOTICE } = load("src/lib/contact/schema.ts");
  const html = renderToStaticMarkup(await load("src/app/privacy/page.tsx").default());
  // Visible text only: styles and markup attributes do not require a new version.
  const policy = html.replace(/<!-- -->/g, "").replace(/<[^>]+>/g, "\n").replace(/\n+/g, "\n").trim();
  assert.equal(fingerprint(PRIVACY_NOTICE, policy), fingerprints[PRIVACY_NOTICE.version], "El texto cambió: actualizá la versión y registrá su huella");
});

test("the policy describes the commercial notice without asserting unverified provider retention", () => {
  const { privacyPolicy } = sourceLoader(resolveConfig(localReview))("src/content/privacy.ts");
  const section = id => JSON.stringify(privacyPolicy.sections.find(item => item.id === id));
  for (const text of ["nombre, empresa, correo electrónico, servicio de interés y descripción", "transita por Resend y se almacena en Zoho Mail", "pendiente de verificación antes de utilizar datos reales"]) assert.ok(section("proveedores").includes(text), text);
  for (const text of ["contraseñas", "credenciales", "información confidencial"]) assert.ok(section("informacion").includes(text), text);
  assert.ok(section("retencion").includes("los datos de la notificación comercial forman parte de la solicitud"));
  assert.ok(section("retencion").includes("no se elimina automáticamente con la solicitud: se elimina manualmente"));
  assert.ok(!JSON.stringify(privacyPolicy).includes("no generan correos"));
});

test("every superseded version keeps an unaltered archive of its notice and policy", () => {
  const current = sourceLoader(resolveConfig(localReview))("src/lib/contact/schema.ts").PRIVACY_NOTICE.version;
  const superseded = Object.keys(fingerprints).filter(version => version !== current);
  for (const version of ["review-v2", "review-v3", "review-v4"]) assert.ok(superseded.includes(version), version);
  for (const version of superseded) {
    const { notice, policy } = JSON.parse(fs.readFileSync(`docs/privacy-history/${version}.json`, "utf8"));
    assert.equal(notice.version, version);
    assert.equal(fingerprint(notice, policy), fingerprints[version], version);
  }
  // Historical evidence is never part of an application image.
  for (const profile of ["public", "review"]) assert.ok(!allowedFiles(profile).some(file => file.startsWith("docs/")));
});

test("TTL stays disabled by default while the policy states that automatic deletion is inactive", () => {
  const { privacyPolicy } = sourceLoader(resolveConfig(localReview))("src/content/privacy.ts");
  assert.ok(JSON.stringify(privacyPolicy).includes("la eliminación automática no está activada"));
  const terraform = fs.readFileSync("infra/bootstrap/dev/firestore-ttl.tf", "utf8");
  for (const name of ["contact_limits", "contact_requests"]) {
    const variable = terraform.split(`variable "firestore_${name}_ttl_enabled" {`)[1]?.split(/^}/m)[0];
    assert.match(variable ?? "", /^\s*default\s*=\s*false\s*$/m, name);
    const resource = terraform.split(`resource "google_firestore_field" "${name}_ttl" {`)[1]?.split(/^}/m)[0];
    assert.match(resource ?? "", new RegExp(`^\\s*count\\s*=\\s*var\\.firestore_${name}_ttl_enabled \\? 1 : 0\\s*$`, "m"), name);
  }
});
