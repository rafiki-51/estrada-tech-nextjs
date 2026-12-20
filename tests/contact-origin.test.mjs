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
const { cloudRunClientAddress, trustedContactOrigin, cloudContactOrigin, contactConfig } = record.exports;
const app = { appEnv: "dev", profile: "review", origin: cloudContactOrigin, vercel: false };
const hmacKey = Buffer.alloc(32, 4).toString("base64");
const env = { K_SERVICE: "estrada-engineering-dev", CONTACT_HMAC_KEY: hmacKey };
const config = contactConfig(app, env);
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

test("the pinned Cloud Run DEV/REVIEW service opts in with CONTACT_HMAC_KEY", () => {
  assert.deepEqual(config, { mode: "firestore", projectId: "estrada-engineering-dev", origin: cloudContactOrigin, hmacKey, queueNotifications: false });
  assert.deepEqual(contactConfig(app, { ...env, CONTACT_BACKEND: "firestore", CONTACT_FIRESTORE_PROJECT: config.projectId }), config);
});

test("cloud configuration rejects invalid scope, keys, and credential overrides before ADC", () => {
  for (const override of [{ profile: "public" }, { appEnv: "prd" }, { appEnv: "local" }, { vercel: true }, { origin: alternateOrigin }]) {
    assert.throws(() => contactConfig({ ...app, ...override }, env), /unavailable/);
  }
  for (const override of [
    { VERCEL: "1" }, { VERCEL_ENV: "preview" },
    { K_SERVICE: undefined }, { K_SERVICE: "other" },
    { CONTACT_BACKEND: "emulator" }, { CONTACT_BACKEND: "disabled" },
    { CONTACT_FIRESTORE_PROJECT: "wrong-project" },
    { CONTACT_HMAC_KEY: undefined }, { CONTACT_HMAC_KEY: "invalid" },
    { CONTACT_HMAC_KEY: hmacKey + "\n" },
    { FIRESTORE_EMULATOR_HOST: "127.0.0.1:8280" },
    { GOOGLE_APPLICATION_CREDENTIALS: "credentials.json" },
    { google_application_credentials: "credentials.json" },
    { GOOGLE_IMPERSONATE_SERVICE_ACCOUNT: "other" },
    { CLOUDSDK_AUTH_IMPERSONATE_SERVICE_ACCOUNT: "other" },
    { GCE_METADATA_HOST: "other" }, { GCE_METADATA_IP: "other" },
  ]) {
    assert.throws(() => contactConfig(app, { ...env, ...override }), /unavailable/);
  }
});

test("only an exact 1 queues commercial notifications, and only in LOCAL with emulator or DEV/REVIEW", () => {
  const local = { ...app, appEnv: "local", origin: "http://127.0.0.1:3184" };
  const localEnv = { CONTACT_BACKEND: "emulator", CONTACT_FIRESTORE_PROJECT: "demo-estrada-contact", FIRESTORE_EMULATOR_HOST: "127.0.0.1:8280", CONTACT_HMAC_KEY: hmacKey };
  for (const [scope, values] of [[app, env], [local, localEnv]]) {
    for (const [value, expected] of [[undefined, false], ["0", false], ["1", true]]) {
      assert.equal(contactConfig(scope, { ...values, CONTACT_COMMERCIAL_NOTIFICATION: value }).queueNotifications, expected);
    }
    for (const value of ["", " 1", "1\n", "01", "true", "yes", "2"]) {
      assert.throws(() => contactConfig(scope, { ...values, CONTACT_COMMERCIAL_NOTIFICATION: value }), /configuration_unavailable/, JSON.stringify(value));
    }
    const enabled = { ...values, CONTACT_COMMERCIAL_NOTIFICATION: "1" };
    for (const override of [{ profile: "public" }, { appEnv: "prd" }, { vercel: true }]) assert.throws(() => contactConfig({ ...scope, ...override }, enabled), /unavailable/);
    assert.throws(() => contactConfig(scope, { ...enabled, VERCEL: "1" }), /unavailable/);
  }
});

test("local loopback keeps its original bucket and never uses cloud forwarded identity", () => {
  const local = { ...config, mode: "emulator", projectId: "demo-estrada-contact", origin: "http://127.0.0.1:3184" };
  const req = headers => new Request(`${local.origin}/api/contact`, { headers: { origin: local.origin, host: "127.0.0.1:3184", ...headers } });
  assert.equal(trustedContactOrigin(req({}), local), trustedContactOrigin(req({ "x-forwarded-for": "8.8.8.8", "x-real-ip": "9.9.9.9" }), local));
  assert.throws(() => trustedContactOrigin(req({ origin: "http://127.0.0.1:3183" }), local), /origin_rejected/);
});
