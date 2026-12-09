import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { resolveConfig, assertCoherent } from "./app-config.mjs";

export function sha256(value) { return createHash("sha256").update(value).digest("hex"); }

export function validateManifest(manifest) {
  if (!manifest || manifest.schemaVersion !== 1 || !["local", "dev", "prd"].includes(manifest.appEnv)
    || !["public", "review"].includes(manifest.profile) || typeof manifest.origin !== "string"
    || typeof manifest.indexable !== "boolean" || typeof manifest.vercel !== "boolean"
    || !/^[a-f0-9]{64}$/.test(manifest.artifactId ?? "")
    || !/^(unknown|[a-f0-9]{40})$/.test(manifest.revision ?? "")) throw new Error("Manifiesto de aplicación inválido");
  return manifest;
}

export function validateArtifact(root, env, { explicit = false, standalone = false } = {}) {
  if (explicit && ["APP_ENV", "APP_BUILD_PROFILE", "APP_ORIGIN"].some(key => typeof env[key] !== "string" || !env[key])) throw new Error("Se requiere configuración explícita de aplicación");
  const manifestBytes = fs.readFileSync(path.join(root, ".app-build/manifest.json"));
  const manifest = validateManifest(JSON.parse(manifestBytes));
  assertCoherent(manifest, resolveConfig(env));
  const ready = JSON.parse(fs.readFileSync(path.join(root, ".app-build/ready.json"), "utf8"));
  const buildId = fs.readFileSync(path.join(root, ".app-next/BUILD_ID"), "utf8").trim();
  if (!buildId || ready.schemaVersion !== 1 || ready.artifactId !== manifest.artifactId
    || ready.nextBuildId !== buildId || ready.manifestHash !== sha256(manifestBytes)) throw new Error("Build incompleto o marcador incompatible; recompilar");
  if (standalone && (!fs.statSync(path.join(root, "server.js")).isFile()
    || !/^[a-f0-9]{64}$/.test(manifest.provenance?.contextDigest ?? "")
    || manifest.provenance?.baseCommit !== manifest.revision || manifest.vercel)) throw new Error("Artefacto standalone sin procedencia válida");
  return { manifest, buildId };
}

export function createReady(root, manifest) {
  validateManifest(manifest);
  const nextBuildId = fs.readFileSync(path.join(root, ".app-next/BUILD_ID"), "utf8").trim();
  if (!nextBuildId) throw new Error("BUILD_ID ausente");
  return { schemaVersion: 1, artifactId: manifest.artifactId, nextBuildId, manifestHash: sha256(fs.readFileSync(path.join(root, ".app-build/manifest.json"))) };
}
