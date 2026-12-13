import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { createRequire } from "node:module";
import ts from "typescript";

const nativeRequire = createRequire(import.meta.url);
const record = { exports: {} };
const code = ts.transpileModule(fs.readFileSync("src/lib/contact/server/policy.ts", "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
vm.runInThisContext(`(function(module,exports,require){${code}\n})`)(record, record.exports, name => name === "server-only" ? {} : nativeRequire(name));
const { cloudRunClientAddress, trustedContactOrigin, cloudContactOrigin, contactConfig, contactOriginProbe } = record.exports;
const config = { mode: "firestore", projectId: "estrada-engineering-dev", origin: cloudContactOrigin, hmacKey: Buffer.alloc(32, 4).toString("base64") };
const alternateOrigin = "https://estrada-engineering-dev-wnjpeif3vq-ue.a.run.app";
const proxyOrigin = "http://127.0.0.1:3183";
const request = (overrides = {}, serviceOrigin = cloudContactOrigin) => new Request(`${serviceOrigin}/api/contact`, { headers: { host: new URL(serviceOrigin).host, origin: serviceOrigin, "x-forwarded-for": "8.8.8.8", ...overrides } });

test("one trusted Cloud Run hop ignores spoofed prefixes and alternative IP/identity headers", () => {
  const key = trustedContactOrigin(request(), config);
  assert.equal(trustedContactOrigin(request({ "x-forwarded-for": "invalid-client-value, 192.0.2.1, 8.8.8.8", "x-real-ip": "9.9.9.9", forwarded: "for=9.9.9.9", "x-goog-authenticated-user-id": "forged", "x-serverless-authorization": "forged" }), config), key);
  assert.notEqual(trustedContactOrigin(request({ "x-forwarded-for": "8.8.4.4" }), config), key);
  assert.match(key, /^[a-f0-9]{64}$/);
});

test("IPv6 spelling and IPv4-mapped IPv6 cannot select alternate rate buckets", () => {
  const parse = value => cloudRunClientAddress(new Headers({ "x-forwarded-for": value }));
  assert.equal(parse("2001:4860:4860:0:0:0:0:8888"), parse("2001:4860:4860::8888"));
  assert.equal(parse("::ffff:8.8.8.8"), parse("8.8.8.8"));
  for (const value of ["", "unknown", "8.8.8.8,", "[2001:4860::8888]:443", "fe80::1%eth0", "x".repeat(1025)]) assert.throws(() => parse(value), /cloud_origin_unverified/);
});

test("both exact service hosts accept their own Origin and the authenticated loopback proxy", () => {
  const id = trustedContactOrigin(request(), config);
  for (const serviceOrigin of [cloudContactOrigin, alternateOrigin]) {
    assert.equal(trustedContactOrigin(request({}, serviceOrigin), config), id);
    assert.equal(trustedContactOrigin(request({ origin: proxyOrigin, "sec-fetch-site": "same-origin" }, serviceOrigin), config), id);
  }
});

test("cloud rejects mismatched origins, unexpected hosts and cross-site requests", () => {
  for (const overrides of [
    { origin: alternateOrigin },
    { origin: "https://evil.example" },
    { origin: "null" },
    { origin: "http://127.0.0.1:3184" },
    { host: "evil.example", "x-forwarded-host": new URL(alternateOrigin).host },
    { host: `${new URL(alternateOrigin).host}.evil.example`, origin: proxyOrigin },
    { host: "127.0.0.1:3183", origin: proxyOrigin },
    { origin: proxyOrigin, "sec-fetch-site": "cross-site" },
  ]) {
    assert.throws(() => trustedContactOrigin(request(overrides), config), /origin_rejected/);
  }
  const missingHost = request();
  missingHost.headers.delete("host");
  assert.throws(() => trustedContactOrigin(missingHost, config), /origin_rejected/);
});

test("prepared resolver does not activate cloud intake or bypass PUBLIC/Vercel/emulator guards", () => {
  const app = { appEnv: "dev", profile: "review", origin: cloudContactOrigin, vercel: false };
  const env = { CONTACT_BACKEND: "firestore", CONTACT_FIRESTORE_PROJECT: "estrada-engineering-dev", K_SERVICE: "estrada-engineering-dev" };
  assert.throws(() => contactConfig(app, env), /cloud_origin_unverified/);
  assert.throws(() => contactConfig({ ...app, profile: "public" }, env), /unavailable/);
  assert.throws(() => contactConfig(app, { ...env, VERCEL: "1" }), /unavailable/);
});

test("the temporary probe is scoped to Cloud Run DEV/REVIEW and uses a separate HMAC domain", () => {
  const app = { appEnv: "dev", profile: "review", origin: cloudContactOrigin, vercel: false };
  const env = { K_SERVICE: "estrada-engineering-dev", CONTACT_ORIGIN_PROBE_KEY: config.hmacKey };
  const id = contactOriginProbe(request(), app, env);
  assert.match(id, /^[a-f0-9]{64}$/);
  assert.notEqual(id, trustedContactOrigin(request(), config));
  assert.equal(contactOriginProbe(request({ origin: proxyOrigin, "sec-fetch-site": "same-origin" }, alternateOrigin), app, env), id);
  assert.equal(contactOriginProbe(request({ "x-forwarded-for": "192.0.2.1, 8.8.8.8" }), app, env), id);
  assert.notEqual(contactOriginProbe(request({ "x-forwarded-for": "8.8.4.4" }), app, env), id);
  for (const override of [{ profile: "public" }, { appEnv: "prd" }, { appEnv: "local" }, { vercel: true }, { origin: "https://other.example" }]) {
    assert.throws(() => contactOriginProbe(request(), { ...app, ...override }, env), /unavailable/);
  }
  for (const override of [{ VERCEL: "1" }, { VERCEL_ENV: "preview" }, { K_SERVICE: "other" }, { CONTACT_ORIGIN_PROBE_KEY: "" }]) {
    assert.throws(() => contactOriginProbe(request(), app, { ...env, ...override }), /unavailable/);
  }
});

test("local loopback keeps its original bucket and never uses cloud forwarded identity", () => {
  const local = { ...config, mode: "emulator", projectId: "demo-estrada-contact", origin: "http://127.0.0.1:3184" };
  const req = headers => new Request(`${local.origin}/api/contact`, { headers: { origin: local.origin, host: "127.0.0.1:3184", ...headers } });
  assert.equal(trustedContactOrigin(req({}), local), trustedContactOrigin(req({ "x-forwarded-for": "8.8.8.8", "x-real-ip": "9.9.9.9" }), local));
  assert.throws(() => trustedContactOrigin(req({ origin: "http://127.0.0.1:3183" }), local), /origin_rejected/);
});
