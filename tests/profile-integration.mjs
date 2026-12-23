// Explicit opt-in integration suite: builds and starts only loopback instances.
import fs from "node:fs";
import assert from "node:assert/strict";
import { spawn, fork } from "node:child_process";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import { candidates, draftCandidates, publishedCandidates, archivedProjectText, assertPublicText, inspectArtifact } from "../scripts/inspect-artifact.mjs";

const published = publishedCandidates();
const drafts = draftCandidates();
assert.equal(published.length, 4);
assert.equal(drafts.length, 5);
const featuredSlug = "estrada-engineering";
const featured = published.find(project => project.slug === featuredSlug);
assert.ok(featured, "Estrada debe estar publicado");
// Text between two markers of the served HTML; fails if either marker is missing.
function between(text, start, end, label) {
  const from = text.indexOf(start);
  const to = text.indexOf(end, from + start.length);
  assert.ok(from >= 0 && to > from, `Sección no encontrada: ${label}`);
  return text.slice(from, to);
}

const env = { ...process.env, NEXT_TELEMETRY_DISABLED: "1" };
for (const key of ["APP_ENV", "APP_BUILD_PROFILE", "APP_ORIGIN", "NODE_ENV", "VERCEL", "VERCEL_ENV", "VERCEL_URL"]) delete env[key];
// This suite never uses a contact backend. Deleting these keys is not enough:
// the launcher and Next.js load .env files, which only fill undefined variables.
// Any CONTACT_BACKEND other than "emulator"/"firestore" fails closed in contactConfig().
const contactIsolation = {
  CONTACT_BACKEND: "disabled",
  CONTACT_FIRESTORE_PROJECT: "", CONTACT_HMAC_KEY: "", CONTACT_COMMERCIAL_NOTIFICATION: "", FIRESTORE_EMULATOR_HOST: "", K_SERVICE: "",
  GOOGLE_APPLICATION_CREDENTIALS: "", GOOGLE_IMPERSONATE_SERVICE_ACCOUNT: "", CLOUDSDK_AUTH_IMPERSONATE_SERVICE_ACCOUNT: "",
  GCE_METADATA_HOST: "", GCE_METADATA_IP: "",
};
// Windows variable names are case-insensitive: drop inherited variants first.
for (const key of Object.keys(env)) if (Object.hasOwn(contactIsolation, key.toUpperCase())) delete env[key];
Object.assign(env, contactIsolation);
const report = [];
async function command(args, overrides = {}, expected = 0) {
  const child = spawn(process.execPath, ["scripts/app.mjs", ...args], { env: { ...env, ...overrides }, stdio: ["ignore", "pipe", "pipe"] });
  let output = "";
  child.stdout.on("data", data => output += data);
  child.stderr.on("data", data => output += data);
  const [code] = await once(child, "exit");
  assert.equal(code, expected, output.slice(-5000));
  return output;
}
async function serve(profile, overrides = {}) {
  const child = fork("scripts/app.mjs", ["start", "--port=3197", "--host=127.0.0.1"], { env: { ...env, ...overrides }, stdio: ["ignore", "pipe", "pipe", "ipc"] });
  let output = "";
  child.stdout.on("data", data => output += data);
  child.stderr.on("data", data => output += data);
  const exit = once(child, "exit");
  try {
    let ready = false;
    for (let attempt = 0; attempt < 100; attempt++) {
      if (child.exitCode !== null) throw new Error(output);
      if (output.includes("Ready in")) { ready = true; break; }
      await delay(100);
    }
    assert.ok(ready, output);
    const blocked = await command(["build", "--env=local", "--profile=public", "--origin=http://127.0.0.1:3000"], {}, 1);
    assert.match(blocked, /otro proceso/);
    const base = "http://127.0.0.1:3197";
    // The only blog article is a draft: served in REVIEW, 404 in PUBLIC.
    const reviewOnly = new Set(["/blog/iam-explicado-simple"]);
    for (const pathname of ["/", "/projects", "/contact", "/about", "/professional-profile", "/en-profile", "/services/cloud-solutions", "/blog", "/blog/iam-explicado-simple"]) {
      const response = await fetch(`${base}${pathname}`);
      const text = await response.text();
      if (reviewOnly.has(pathname) && profile !== "review") { assert.equal(response.status, 404, pathname); continue; }
      assert.equal(response.status, 200, pathname);
      const productive = overrides.APP_ENV === "prd" || overrides.VERCEL_ENV === "production";
      assert.equal(response.headers.get("x-robots-tag"), productive ? null : "noindex, nofollow");
      if (!productive) { assert.match(text, /noindex/); assert.ok(!text.includes('rel="canonical"')); }
      else assert.ok(text.includes('rel="canonical"'), pathname);
      if (profile === "public") assertPublicText(text, pathname);
      if (pathname === "/contact") {
        assert.ok(!/<form\b|type="submit"/.test(text));
        // useSearchParams is behind Suspense: review HTML contains its fallback;
        // hydration of the actual form requires the separate isolated browser check.
        assert.equal(text.includes("Preparando el formulario de revisión"), profile === "review");
        if (profile === "public") assert.ok(!text.includes('role="form"'));
      }
    }
    // Real server Flight response; browser navigation/prefetch remains a separate check.
    const rsc = await fetch(`${base}/projects?_rsc=phase-test`, { headers: { RSC: "1" } });
    assert.match(rsc.headers.get("content-type"), /text\/x-component/);
    if (overrides.APP_ENV !== "prd" && overrides.VERCEL_ENV !== "production") assert.equal(rsc.headers.get("x-robots-tag"), "noindex, nofollow");
    const flight = await rsc.text();
    if (profile === "public") assertPublicText(flight, "Flight /projects");
    else assert.ok(flight.includes("RafaPet"));
    // REVIEW serves the nine records; PUBLIC serves the approved ones and answers 404 for drafts
    // without exposing any draft text.
    for (const project of candidates()) {
      const response = await fetch(`${base}/projects/${project.slug}`);
      const text = await response.text();
      const isPublished = published.some(item => item.slug === project.slug);
      assert.equal(response.status, profile === "review" || isPublished ? 200 : 404, project.slug);
      if (profile === "public") assertPublicText(text, `/projects/${project.slug}`);
      if (profile === "public" && isPublished) assert.ok(text.includes(project.summary), `${project.slug}: resumen publicado`);
    }
    // Featured projects: only Estrada in PUBLIC, on the home page and on /projects.
    const home = await (await fetch(`${base}/`)).text();
    const portfolio = await (await fetch(`${base}/projects`)).text();
    const featuredBlock = between(portfolio, 'id="featured-projects-title"', 'id="catalogo"', "Proyectos destacados");
    const catalog = portfolio.slice(portfolio.indexOf('id="catalogo"'));
    if (profile === "public") {
      for (const project of published) {
        const isFeatured = project.slug === featuredSlug;
        assert.equal(home.includes(project.summary), isFeatured, `portada: ${project.slug}`);
        assert.equal(featuredBlock.includes(project.summary), isFeatured, `destacados de /projects: ${project.slug}`);
        assert.ok(catalog.includes(project.summary), `catálogo de /projects: ${project.slug}`);
      }
    } else {
      const rafapet = candidates().find(project => project.slug === "rafapet");
      for (const text of [home, featuredBlock]) {
        assert.ok(text.includes(featured.summary) && text.includes(rafapet.summary), "destacados de REVIEW");
        assert.ok(text.indexOf(featured.summary) < text.indexOf(rafapet.summary), "Estrada precede a RafaPet");
      }
    }
    // Archived projects with an approved legacy redirect answer 308 -> /projects in every profile;
    // neither that response nor its destination may contain their own texts.
    const archivedRedirects = ["academic-system", "gym-system", "product-comparator"];
    const archivedMarkers = archivedProjectText(archivedRedirects);
    const assertNoArchivedText = (text, label) => {
      for (const marker of archivedMarkers) assert.ok(!text.includes(marker) && !text.includes(JSON.stringify(marker).slice(1, -1)), `Texto archivado en ${label}`);
    };
    for (const slug of archivedRedirects) {
      const route = `/projects/${slug}`;
      const redirect = await fetch(`${base}${route}`, { redirect: "manual" });
      assert.equal(redirect.status, 308, route);
      const location = new URL(redirect.headers.get("location"), base);
      assert.equal(location.origin, new URL(base).origin, route);
      assert.equal(`${location.pathname}${location.search}${location.hash}`, "/projects", route);
      assertNoArchivedText(await redirect.text(), `308 ${route}`);
      const destination = await fetch(location);
      assert.equal(destination.status, 200, `${route} destination`);
      assertNoArchivedText(await destination.text(), `destino de ${route}`);
    }
    // Unknown slugs without a redirect remain 404.
    for (const route of ["/projects/not-authorized"]) assert.equal((await fetch(`${base}${route}`)).status, 404, route);
    // Without a backend, REVIEW reports it as unavailable; PUBLIC and Vercel hide it.
    const contactStatus = await fetch(`${base}/api/contact`);
    assert.equal(contactStatus.status, profile === "review" ? 503 : 404, "/api/contact");
    assert.deepEqual(await contactStatus.json(), { enabled: false });
    // Old project URLs: destination derived from the approved list (rafapet is not approved).
    for (const [route, destination] of [["/projects/amipet", "/projects"], ["/projects/event-management-platform", "/projects/invitaciones-digitales"]]) {
      const redirect = await fetch(`${base}${route}`, { redirect: "manual" });
      assert.equal(redirect.status, 308, route);
      const location = new URL(redirect.headers.get("location"), base);
      assert.equal(location.origin, new URL(base).origin, route);
      assert.equal(`${location.pathname}${location.search}${location.hash}`, destination, route);
      const target = await fetch(location);
      assert.equal(target.status, 200, `destino de ${route}`);
      if (profile === "public") assertPublicText(await target.text(), `destino de ${route}`);
    }
    // Drafts never reach the sitemap; published projects appear only where it is indexable (PRD PUBLIC).
    const indexable = overrides.APP_ENV === "prd" || overrides.VERCEL_ENV === "production";
    const xml = await (await fetch(`${base}/sitemap.xml`)).text();
    for (const project of drafts) assert.ok(!xml.includes(`/projects/${project.slug}`), `borrador en sitemap: ${project.slug}`);
    for (const project of published) assert.equal(xml.includes(`/projects/${project.slug}</loc>`), profile === "public" && indexable, `sitemap: ${project.slug}`);
    assert.ok(!xml.includes("/blog/iam-explicado-simple"), "draft article in sitemap");
    const robots = await (await fetch(`${base}/robots.txt`)).text();
    assert.match(robots, overrides.APP_ENV === "prd" || overrides.VERCEL_ENV === "production" ? /Allow: \// : /Disallow: \//);
    // Fetch a client asset and verify headers/content as served, not only on disk.
    const html = await (await fetch(`${base}/projects`)).text();
    const asset = /src="([^\"]+\/_next\/static\/[^\"]+\.js[^\"]*)"/.exec(html) ?? /src="(\/_next\/static\/[^\"]+\.js[^\"]*)"/.exec(html);
    assert.ok(asset, "client asset");
    const js = await fetch(new URL(asset[1].replaceAll("&amp;", "&"), base));
    assert.equal(js.status, 200);
    if (overrides.APP_ENV !== "prd" && overrides.VERCEL_ENV !== "production") assert.equal(js.headers.get("x-robots-tag"), "noindex, nofollow");
    if (profile === "public") assertPublicText(await js.text(), "client JS HTTP");
    report.push({ test: `HTTP/Flight/routes/metadata/form/lock ${profile}`, result: "passed" });
  } finally {
    child.send("stop");
    await exit;
  }
}

await command(["build"], {}, 1);
await command(["build", "--env=prd", "--profile=review", "--origin=https://estradatechsolutions.com"], {}, 1);
await command(["build", "--env=local", "--profile=review", "--origin=http://127.0.0.1:3000"]);
report.push(inspectArtifact());
await command(["start"], { APP_ENV: "prd", APP_BUILD_PROFILE: "public", APP_ORIGIN: "https://estradatechsolutions.com" }, 1);
await serve("review");
const cloudDev = { APP_ENV: "dev", APP_BUILD_PROFILE: "review", APP_ORIGIN: "https://dev.example.com", NODE_ENV: "production" };
await command(["build"], cloudDev);
report.push(inspectArtifact());
await serve("review", cloudDev);
await command(["build", "--env=local", "--profile=public", "--origin=http://127.0.0.1:3000"]);
report.push(inspectArtifact());
await command(["start"], { APP_ENV: "local", APP_BUILD_PROFILE: "review", APP_ORIGIN: "http://127.0.0.1:3000" }, 1);
await serve("public");
// Build-time compatibility simulation; this is NOT a Vercel platform output test.
const vercelProduction = { VERCEL: "1", VERCEL_ENV: "production" };
await command(["build"], vercelProduction);
report.push(inspectArtifact());
await serve("public", vercelProduction);
const vercelPreview = { VERCEL: "1", VERCEL_ENV: "preview", VERCEL_URL: "preview.example.com" };
await command(["build"], vercelPreview);
report.push(inspectArtifact());
await serve("public", vercelPreview);
fs.writeFileSync(".app-build/integration-report.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
