import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveConfig, assertCoherent } from "../scripts/app-config.mjs";
import { localReview, localPublic, production } from "./config-fixtures.mjs";

test("approved matrix is independent from NODE_ENV", () => {
  for (const nodeEnv of ["production", "development", "test", undefined]) {
    assert.equal(resolveConfig({ ...localReview, NODE_ENV: nodeEnv }).profile, "review");
    assert.equal(resolveConfig({ ...production, NODE_ENV: nodeEnv }).profile, "public");
  }
  for (const profile of ["review", "public"]) {
    assert.equal(resolveConfig({ APP_ENV: "dev", APP_BUILD_PROFILE: profile, APP_ORIGIN: "https://dev.example.com", NODE_ENV: "production" }).indexable, false);
  }
});

test("missing, invalid and incompatible configuration fails closed", () => {
  for (const env of [
    {}, { ...localReview, APP_ENV: "" }, { ...localReview, APP_ENV: "DEV" },
    { ...localReview, APP_BUILD_PROFILE: "" }, { ...localReview, APP_BUILD_PROFILE: "other" },
    { ...production, APP_BUILD_PROFILE: "review" }, { ...localReview, APP_ORIGIN: "" },
    ...["https://user:password@example.com", "https://example.com/path", "https://example.com/?q=x", "https://example.com/#x", "file:///tmp/x"].map(APP_ORIGIN => ({ ...production, APP_ORIGIN })),
    { ...localReview, APP_ORIGIN: "http://example.com" },
    { ...production, APP_ORIGIN: "http://estradatechsolutions.com" },
    { ...production, APP_ORIGIN: "https://other.example.com" },
    { APP_ENV: "dev", APP_BUILD_PROFILE: "review", APP_ORIGIN: "https://estradatechsolutions.com" },
    { ...localReview, VERCEL: "1", VERCEL_ENV: "preview", VERCEL_URL: "preview.example.com" },
    { VERCEL: "" }, { VERCEL_ENV: "" }, { VERCEL_ENV: "development" },
    { VERCEL_ENV: "preview" },
  ]) assert.throws(() => resolveConfig(env));
});

test("Vercel compatibility only supplies public defaults", () => {
  const prd = resolveConfig({ VERCEL: "1", VERCEL_ENV: "production" });
  assert.equal(prd.profile, "public");
  assert.equal(prd.indexable, true);
  const preview = resolveConfig({ VERCEL: "1", VERCEL_ENV: "preview", VERCEL_URL: "preview.example.com" });
  assert.equal(preview.profile, "public");
  assert.equal(preview.origin, "https://preview.example.com");
  assert.equal(preview.indexable, false);
  assert.throws(() => resolveConfig({ VERCEL_ENV: "production", APP_ENV: "" }));
});

test("artifact configuration cannot be expanded or changed at runtime", () => {
  const manifest = resolveConfig(localPublic);
  assert.doesNotThrow(() => assertCoherent(manifest, resolveConfig(localPublic)));
  assert.throws(() => assertCoherent(manifest, resolveConfig(localReview)));
  assert.throws(() => assertCoherent(manifest, resolveConfig(production)));
  assert.throws(() => assertCoherent(manifest, { ...manifest, origin: "http://127.0.0.1:3100" }));
});
