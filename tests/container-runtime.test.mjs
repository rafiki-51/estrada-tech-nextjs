import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { sha256, createReady, validateArtifact } from "../scripts/artifact-validation.mjs";
import { validateContainerRuntime } from "../scripts/container-entrypoint.mjs";
import { resolveConfig } from "../scripts/app-config.mjs";

function fixture(run) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "estrada-container-test-"));
  try {
    fs.mkdirSync(path.join(root, ".app-build")); fs.mkdirSync(path.join(root, ".app-next"));
    const env = { APP_ENV: "local", APP_BUILD_PROFILE: "public", APP_ORIGIN: "http://127.0.0.1:3182", NODE_ENV: "production", PORT: "8080" };
    const revision = "a".repeat(40);
    const manifest = { ...resolveConfig(env), revision, artifactId: sha256("fixture"), provenance: { baseCommit: revision, contextDigest: sha256("context") } };
    fs.writeFileSync(path.join(root, ".app-build/manifest.json"), JSON.stringify(manifest));
    fs.writeFileSync(path.join(root, ".app-next/BUILD_ID"), "test-build");
    fs.writeFileSync(path.join(root, "server.js"), "throw new Error('must not execute in unit tests');");
    fs.writeFileSync(path.join(root, ".app-build/ready.json"), JSON.stringify(createReady(root, manifest)));
    run(root, env, manifest);
  } finally {
    if (path.dirname(root) !== path.resolve(os.tmpdir()) || !path.basename(root).startsWith("estrada-container-test-") || fs.lstatSync(root).isSymbolicLink()) throw new Error("Destino de limpieza de prueba inválido");
    fs.rmSync(root, { recursive: true });
  }
}

test("container runtime validates an explicit coherent artifact without starting its server", () => fixture((root, env) => {
  assert.equal(validateContainerRuntime(root, env).buildId, "test-build");
}));

test("container runtime fails closed for mode, port, missing values and profile conversion", () => fixture((root, env) => {
  for (const override of [
    { NODE_ENV: "development" }, { NODE_ENV: undefined }, { PORT: undefined }, { PORT: "" }, { PORT: "0" }, { PORT: "65536" }, { PORT: "8080abc" },
    { APP_ENV: undefined }, { APP_BUILD_PROFILE: undefined }, { APP_ORIGIN: undefined }, { APP_BUILD_PROFILE: "review" },
    { APP_ENV: "prd", APP_ORIGIN: "https://estradatechsolutions.com" }, { NEXT_MANUAL_SIG_HANDLE: "1" },
    { VERCEL: "1", VERCEL_ENV: "production" },
  ]) assert.throws(() => validateContainerRuntime(root, { ...env, ...override }));
}));

test("ready marker binds both manifest bytes and the exact Next BUILD_ID", () => fixture((root, env) => {
  fs.writeFileSync(path.join(root, ".app-next/BUILD_ID"), "other-build");
  assert.throws(() => validateArtifact(root, env));
  fs.writeFileSync(path.join(root, ".app-next/BUILD_ID"), "test-build");
  fs.appendFileSync(path.join(root, ".app-build/manifest.json"), "\n");
  assert.throws(() => validateArtifact(root, env));
}));

test("an incomplete or malformed artifact is never started", () => fixture((root, env) => {
  fs.writeFileSync(path.join(root, ".app-build/ready.json"), JSON.stringify({ artifactId: sha256("fixture") }));
  assert.throws(() => validateContainerRuntime(root, env));
  fs.rmSync(path.join(root, ".app-build/ready.json"));
  assert.throws(() => validateContainerRuntime(root, env));
}));
