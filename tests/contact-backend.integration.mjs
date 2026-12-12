import { test, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { createHash, randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import ts from "typescript";
import React from "react";

// Explicit integration suite: run via npm run test:contact, never accidentally
// from the ordinary tests/*.test.mjs unit suite without its emulator lifecycle.
const nativeRequire = createRequire(import.meta.url);
const cache = new Map();
function load(file) {
  file = path.resolve(file);
  if (cache.has(file)) return cache.get(file).exports;
  const record = { exports: {} }; cache.set(file, record);
  const source = ts.transpileModule(fs.readFileSync(file, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const require = name => {
    if (name === "server-only") return {};
    if (name.startsWith(".") || name.startsWith("@/")) {
      const base = name.startsWith("@/") ? path.resolve("src", name.slice(2)) : path.resolve(path.dirname(file), name);
      return load(`${base}.ts`);
    }
    return nativeRequire(name);
  };
  // The SDK checks Promise instanceof Promise: keep real async functions in
  // the same realm as the SDK, while still resolving TS/aliases explicitly.
  vm.runInThisContext(`(function(module, exports, require) { ${source}\n})`)(record, record.exports, require);
  return record.exports;
}
const policy = load("src/lib/contact/server/policy.ts");
const store = load("src/lib/contact/server/store.ts");
const handler = load("src/lib/contact/server/handler.ts");
const app = { appEnv: "local", profile: "review", origin: "http://127.0.0.1:3184", vercel: false };
const env = { CONTACT_BACKEND: "emulator", CONTACT_FIRESTORE_PROJECT: "demo-estrada-contact", FIRESTORE_EMULATOR_HOST: "127.0.0.1:8280", CONTACT_HMAC_KEY: Buffer.alloc(32, 7).toString("base64") };
const valid = { name: "Persona ficticia", email: "persona@example.com", company: "Ejemplo", service: "software-engineering", description: "Necesitamos una prueba ficticia del formulario corporativo.", consent: true };
const cfg = policy.contactConfig(app, env);
const db = store.contactFirestore(cfg);
after(async () => { await db.terminate(); });
function req(body, key = randomUUID(), overrides = {}) {
  return new Request(`${app.origin}/api/contact`, { method: "POST", headers: { origin: app.origin, "content-type": "application/json", "idempotency-key": key, ...overrides }, body: typeof body === "string" ? body : JSON.stringify(body) });
}
const unavailable = (a, e) => assert.throws(() => policy.contactConfig(a, e), /unavailable|emulator_required|cloud_origin_unverified/);

test("configuration closes PUBLIC, Vercel, absent/remote emulator and unverified cloud before ADC", () => {
  unavailable({ ...app, profile: "public" }, env);
  unavailable(app, { ...env, VERCEL: "1" });
  unavailable(app, { ...env, FIRESTORE_EMULATOR_HOST: undefined });
  unavailable(app, { ...env, FIRESTORE_EMULATOR_HOST: "firestore.googleapis.com:443" });
  unavailable(app, { ...env, CONTACT_FIRESTORE_PROJECT: "estrada-engineering-dev" });
  unavailable(app, { ...env, CONTACT_BACKEND: undefined });
  unavailable({ ...app, appEnv: "dev" }, { CONTACT_BACKEND: "firestore", CONTACT_FIRESTORE_PROJECT: "estrada-engineering-dev", K_SERVICE: "estrada-engineering-dev" });
  const first = policy.trustedContactOrigin(req({}), cfg);
  assert.equal(policy.trustedContactOrigin(req({}, undefined, { "x-forwarded-for": "203.0.113.12, 10.0.0.1", "x-real-ip": "8.8.8.8" }), cfg), first);
});

test("independent admission persists 30 rolling attempts, blocks 31st and recovers after window", async () => {
  const origin = randomUUID(), now = Date.now();
  for (let i = 0; i < 30; i++) await store.recordContactAttempt(db, origin, now + i);
  await assert.rejects(store.recordContactAttempt(db, origin, now + 100), e => e.status === 429 && e.retryAfter > 0);
  await store.recordContactAttempt(db, origin, now + 900_030);
  assert.equal((await db.doc(`contactLimits/attempts-v1-${origin}`).get()).data().times.length, 1);
});

test("concurrent idempotency stores one contact/outbox and one new quota; conflict/expiry never overwrite", async () => {
  const origin = randomUUID(), key = randomUUID(), now = Date.now();
  const results = await Promise.all([1, 2].map(() => store.persistContact(db, valid, "home", key, origin, cfg.hmacKey, now)));
  assert.equal(results.filter(r => !r.duplicate).length, 1);
  const reference = results[0].reference;
  const data = (await db.doc(`contactRequests/${reference}`).get()).data();
  assert.equal(data.notification.state, "held"); assert.equal(data.notification.attempts, 0);
  assert.equal(data.privacy.mode, "test"); assert.equal(data.idempotency.validUntil, now + 7 * 86400000);
  assert.equal(data.ip, undefined); assert.equal(data.idempotency.key, undefined);
  assert.equal((await db.doc(`contactLimits/new-day-v1-${origin}`).get()).data().count, 1);
  await assert.rejects(store.persistContact(db, { ...valid, company: "Otra" }, "home", key, origin, cfg.hmacKey, now), e => e.status === 409);
  await assert.rejects(store.persistContact(db, valid, "home", key, origin, cfg.hmacKey, now + 7 * 86400000), e => e.code === "idempotency_expired");
  assert.equal((await db.doc(`contactRequests/${reference}`).get()).data().company, "Ejemplo");
});

test("5 rolling new/15m and 20/day UTC are atomic; rejected creations leave no partial document", async () => {
  const origin = randomUUID(); const now = Math.floor(Date.now() / 86400000) * 86400000 + 1000;
  for (let group = 0; group < 4; group++) {
    const time = now + group * 900001;
    for (let i = 0; i < 5; i++) await store.persistContact(db, valid, undefined, randomUUID(), origin, cfg.hmacKey, time);
    await assert.rejects(store.persistContact(db, valid, undefined, randomUUID(), origin, cfg.hmacKey, time), e => e.status === 429);
  }
  await assert.rejects(store.persistContact(db, valid, undefined, randomUUID(), origin, cfg.hmacKey, now + 4 * 900001), e => e.status === 429);
  assert.equal((await db.doc(`contactLimits/new-day-v1-${origin}`).get()).data().count, 20);
  await store.persistContact(db, valid, undefined, randomUUID(), origin, cfg.hmacKey, now + 86400000);
  assert.equal((await db.doc(`contactLimits/new-day-v1-${origin}`).get()).data().count, 1);
});

test("concurrent new quota never exceeds five and rejection leaves no request", async () => {
  const origin = randomUUID(), now = Date.now();
  const keys = Array.from({ length: 6 }, () => randomUUID());
  const results = await Promise.allSettled(keys.map(key => store.persistContact(db, valid, undefined, key, origin, cfg.hmacKey, now)));
  assert.equal(results.filter(r => r.status === "fulfilled").length, 5);
  for (let i = 0; i < results.length; i++) if (results[i].status === "rejected") {
    assert.equal(results[i].reason.status, 429);
    const id = createHash("sha256").update(`contact-idempotency-v1:${keys[i]}`).digest("hex");
    assert.equal((await db.doc(`contactRequests/${id}`).get()).exists, false);
  }
  assert.equal((await db.doc(`contactLimits/new-day-v1-${origin}`).get()).data().count, 5);
});

test("real handler validates server-side, bounds body, charges invalid attempts and sanitizes responses", async () => {
  assert.equal((await handler.contactStatus(app, env)).status, 200);
  assert.equal((await handler.receiveContact(req({ values: valid }, undefined, { origin: "https://evil.example" }), app, env)).status, 403);
  assert.equal((await handler.receiveContact(req({ values: valid }, undefined, { "content-type": "text/plain" }), app, env)).status, 415);
  assert.equal((await handler.receiveContact(req("{"), app, env)).status, 400);
  assert.equal((await handler.receiveContact(req({ values: { ...valid, consent: false } }), app, env)).status, 422);
  assert.equal((await handler.receiveContact(req({ values: valid, injected: true }), app, env)).status, 422);
  assert.equal((await handler.receiveContact(req(" ".repeat(32769)), app, env)).status, 413);
  const key = randomUUID();
  const first = await handler.receiveContact(req({ values: valid }, key), app, env);
  assert.equal(first.status, 201); assert.equal(first.headers.get("cache-control"), "no-store");
  const receipt = await first.json(); assert.equal(receipt.notification, "held"); assert.equal(receipt.email, undefined);
  assert.equal((await handler.receiveContact(req({ values: valid }, key), app, env)).status, 200);
  const origin = policy.trustedContactOrigin(req({}), cfg);
  // Origin rejection occurs before Firestore admission: only seven are eligible.
  assert.equal((await db.doc(`contactLimits/attempts-v1-${origin}`).get()).data().times.length, 7);
});

test("hydrated form stores through its real handler, blocks double click and retries with the same key", async () => {
  const slots = [], effects = []; let cursor = 0, failOnce = true; const submittedKeys = [];
  const hooks = {
    useState(initial) { const i = cursor++; if (!(i in slots)) slots[i] = typeof initial === "function" ? initial() : initial; return [slots[i], value => { slots[i] = typeof value === "function" ? value(slots[i]) : value; }]; },
    useRef(initial) { const i = cursor++; return slots[i] ??= { current: initial }; },
    useEffect(effect, deps) { const i = cursor++; if (!slots[i] || deps.some((d, n) => slots[i][n] !== d)) { slots[i] = deps; effects.push(effect); } },
  };
  async function localFetch(url, options) {
    if (!options?.method) return handler.contactStatus(app, env);
    submittedKeys.push(options.headers["Idempotency-Key"]);
    // Simulate commit succeeded but response was lost. Retry must deduplicate.
    const response = await handler.receiveContact(req(options.body, options.headers["Idempotency-Key"]), app, env);
    if (failOnce) { failOnce = false; throw new Error("simulated lost response"); }
    return response;
  }
  const formCache = new Map();
  function loadForm(filename) {
    if (formCache.has(filename)) return formCache.get(filename).exports;
    const record = { exports: {} }; formCache.set(filename, record);
    const source = ts.transpileModule(fs.readFileSync(filename, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText;
    const require = name => {
      if (name === "react") return hooks;
      if (name.endsWith(".css")) return new Proxy({}, { get: (_, key) => key === "__esModule" ? false : String(key) });
      if (!name.startsWith("@/") && !name.startsWith(".")) return nativeRequire(name);
      const base = name.startsWith("@/") ? path.resolve("src", name.slice(2)) : path.resolve(path.dirname(filename), name);
      const file = [`${base}.ts`, `${base}.tsx`].find(f => fs.existsSync(f)); return loadForm(file);
    };
    vm.runInThisContext(`(function(module,exports,require,fetch,window,crypto){${source}\n})`)(record, record.exports, require, localFetch, {}, { randomUUID });
    return record.exports;
  }
  const { ContactForm } = loadForm(path.resolve("src/components/contact/ContactForm.tsx"));
  const walk = tree => !tree || typeof tree !== "object" ? [] : Array.isArray(tree) ? tree.flatMap(walk) : [tree, ...walk(tree.props?.children)];
  function render() { cursor = 0; const tree = ContactForm({ context: { source: "home" } }); for (const effect of effects.splice(0)) effect(); return tree; }
  let tree = render(); await new Promise(resolve => setImmediate(resolve)); tree = render();
  for (const field of ["name", "email", "company", "service", "description"]) walk(tree).find(e => e.props?.id === `contact-${field}`).props.onChange({ target: { value: valid[field] } });
  walk(tree).find(e => e.props?.id === "contact-consent").props.onChange({ target: { checked: true } });
  tree = render(); const click = walk(tree).find(e => e.type === "button").props.onClick;
  await Promise.all([click(), click()]); tree = render();
  assert.equal(submittedKeys.length, 1);
  assert.ok(walk(tree).find(e => e.props?.role === "status").props.children.includes("No se confirmó"));
  await walk(tree).find(e => e.type === "button").props.onClick(); tree = render();
  assert.equal(submittedKeys[0], submittedKeys[1]);
  assert.equal(walk(tree).find(e => e.type === "button").props.disabled, true);
  assert.ok(walk(tree).find(e => e.props?.role === "status").props.children.includes("Prueba almacenada"));
  assert.ok(React.isValidElement(tree));
});

test("Next HTTP boundary and review page work against emulator without native PII submission", async () => {
  const server = spawn(process.execPath, ["scripts/app.mjs", "dev", "--env=local", "--profile=review", `--origin=${app.origin}`, "--port=3184", "--host=127.0.0.1"], { env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe", "ipc"], windowsHide: true });
  let logs = "";
  server.stdout.on("data", b => { logs += b; }); server.stderr.on("data", b => { logs += b; });
  try {
    const until = Date.now() + 90000; let ready = false;
    while (Date.now() < until) {
      try { const r = await fetch(`${app.origin}/api/contact`); if (r.ok) { ready = true; break; } }
      catch { /* Starting local server. */ }
      if (server.exitCode !== null) throw new Error("Next startup failed");
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    assert.ok(ready, "Next contact endpoint ready");
    const page = await fetch(`${app.origin}/contact`); assert.equal(page.status, 200);
    const html = await page.text(); assert.ok(html.includes("contact-form-title")); assert.ok(!/<form\b/i.test(html));
    const key = randomUUID();
    const post = () => fetch(`${app.origin}/api/contact`, { method: "POST", headers: { origin: app.origin, "content-type": "application/json", "idempotency-key": key }, body: JSON.stringify({ values: { ...valid, description: "Prueba HTTP ficticia para la nueva ruta del formulario." } }) });
    const created = await post(); assert.equal(created.status, 201);
    const repeated = await post(); assert.equal(repeated.status, 200);
    assert.equal((await repeated.json()).reference, (await created.json()).reference);
    const badOrigin = await fetch(`${app.origin}/api/contact`, { method: "POST", headers: { origin: "https://untrusted.example" } }); assert.equal(badOrigin.status, 403);
  } finally {
    if (server.connected) server.send("stop");
    await new Promise(resolve => server.exitCode !== null ? resolve() : server.once("exit", resolve));
    fs.mkdirSync(".container-evidence/contact-tools", { recursive: true });
    fs.writeFileSync(".container-evidence/contact-tools/next-test.log", logs);
  }
});
