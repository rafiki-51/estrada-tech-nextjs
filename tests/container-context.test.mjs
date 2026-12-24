import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { allowedFiles, commonFiles, safeFile, sourcePath, contextDigest, contextOwner, verifyContext } from "../scripts/container-context.mjs";
import { publishedContextBytes, publishedContextFile } from "../scripts/project-content.mjs";
import { acquireStagingLock, verifySourceContext } from "../scripts/prepare-container-context.mjs";
import { sha256 } from "../scripts/artifact-validation.mjs";
import { resolveConfig } from "../scripts/app-config.mjs";

function fixture(run) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "estrada-context-test-"));
  try { run(root); } finally {
    if (path.dirname(root) !== path.resolve(os.tmpdir()) || !path.basename(root).startsWith("estrada-context-test-") || fs.lstatSync(root).isSymbolicLink()) throw new Error("Limpieza de prueba no autorizada");
    fs.rmSync(root, { recursive: true });
  }
}
// A repository fixture (source: true) holds the files entries come from: the derived PUBLIC
// file has no repository copy and comes from the inventory.
function populate(root, profile = "public", { source = false } = {}) {
  const files = allowedFiles(profile).map(relative => {
    const name = path.join(root, relative);
    fs.mkdirSync(path.dirname(name), { recursive: true });
    fs.writeFileSync(name, relative);
    const origin = sourcePath(relative);
    if (source && origin !== relative) fs.writeFileSync(path.join(root, origin), origin);
    return { path: relative, bytes: Buffer.byteLength(relative), sha256: sha256(relative), sourceHash: sha256(origin) };
  });
  const receipt = { owner: contextOwner, schemaVersion: 1, config: resolveConfig({ APP_ENV: "local", APP_BUILD_PROFILE: profile, APP_ORIGIN: "http://127.0.0.1:3182" }), provenance: { baseCommit: "a".repeat(40), workingTreeDirty: true }, files };
  receipt.contextDigest = contextDigest(receipt);
  fs.writeFileSync(path.join(root, "build-context.json"), JSON.stringify(receipt));
  return receipt;
}

test("explicit PUBLIC inventory excludes candidates, history, documentation and host outputs", () => {
  assert.ok(!allowedFiles("public").includes("src/content/project-candidates.ts"));
  for (const profile of ["public", "review"]) assert.ok(!allowedFiles(profile).some(file => /content\/projects\.ts|MIGRACION|AGENTS|\.env|^node_modules|^\.app-/.test(file)));
  assert.ok(allowedFiles("review").includes("src/content/project-candidates.ts"));
  assert.throws(() => allowedFiles("unknown"));
});

test("PUBLIC carries only the derived published subset; REVIEW never receives it", () => {
  assert.equal(publishedContextFile, "src/content/published-projects.json");
  assert.ok(allowedFiles("public").includes(publishedContextFile));
  assert.ok(!allowedFiles("review").includes(publishedContextFile));
  assert.equal(sourcePath(publishedContextFile), "src/content/project-candidates.ts");
  assert.equal(sourcePath("next.config.ts"), "next.config.ts");
  // New sources needed by both profiles are part of the audited inventory and of the image allowlist.
  for (const file of ["scripts/project-content.mjs", "src/content/project-publication.mjs"]) assert.ok(commonFiles.includes(file), file);
  assert.match(fs.readFileSync(".dockerignore", "utf8"), /^!scripts\/project-content\.mjs\r?$/m);
  // The staged bytes hold the four approved records and nothing from the drafts.
  const staged = JSON.parse(publishedContextBytes().toString("utf8"));
  assert.deepEqual(staged.map(project => project.slug).sort(), ["containerized-applications-lab", "estrada-engineering", "integracion-analisis-datos", "invitaciones-digitales"]);
  assert.ok(staged.every(project => project.publication === "published"));
  const text = JSON.stringify(staged);
  for (const slug of ["rafapet", "bandtour", "pethealth", "roomies", "diseno-redes-empresariales"]) assert.ok(!text.includes(`"slug":"${slug}"`), slug);
});

test("context verifies every hash and rejects extra or missing inputs", () => fixture(root => {
  populate(root);
  assert.equal(verifyContext(root).config.profile, "public");
  fs.writeFileSync(path.join(root, "unexpected.txt"), "unexpected");
  assert.throws(() => verifyContext(root));
  fs.rmSync(path.join(root, "unexpected.txt"));
  fs.appendFileSync(path.join(root, "Dockerfile"), "changed");
  assert.throws(() => verifyContext(root));
}));

test("profile and inventory cannot be mixed by changing the receipt", () => fixture(root => {
  const receipt = populate(root);
  receipt.config = { ...receipt.config, profile: "review" };
  receipt.contextDigest = contextDigest(receipt);
  fs.writeFileSync(path.join(root, "build-context.json"), JSON.stringify(receipt));
  assert.throws(() => verifyContext(root));
}));

test("a previously valid snapshot is stale when an authorized source changes", () => fixture(root => fixture(source => {
  populate(root); populate(source, "public", { source: true });
  assert.equal(verifySourceContext(root, source).config.profile, "public");
  // The derived PUBLIC file goes stale when the inventory it comes from changes.
  fs.appendFileSync(path.join(source, "src/content/project-candidates.ts"), "changed-inventory");
  assert.throws(() => verifySourceContext(root, source), /Contexto obsoleto/);
  fs.writeFileSync(path.join(source, "src/content/project-candidates.ts"), "src/content/project-candidates.ts");
  assert.equal(verifySourceContext(root, source).config.profile, "public");
  fs.appendFileSync(path.join(source, "Dockerfile"), "changed-source");
  assert.throws(() => verifySourceContext(root, source));
})));

// Writes a receipt with a coherent digest, as the preparation tool would have written it.
function writeReceipt(root, receipt) {
  receipt.contextDigest = contextDigest(receipt);
  fs.writeFileSync(path.join(root, "build-context.json"), JSON.stringify(receipt));
  return receipt;
}
const byPath = (a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
// A PUBLIC snapshot prepared under an older allowlist: it lacks one file HEAD now allows and
// holds one HEAD no longer allows. Its own receipt describes it exactly.
const legacyInput = "scripts/legacy-input.mjs";
function legacySnapshot(root) {
  const receipt = populate(root);
  const [removed] = receipt.files.splice(1, 1);
  fs.rmSync(path.join(root, ...removed.path.split("/")));
  fs.mkdirSync(path.join(root, "scripts"), { recursive: true });
  fs.writeFileSync(path.join(root, ...legacyInput.split("/")), legacyInput);
  receipt.files.push({ path: legacyInput, bytes: Buffer.byteLength(legacyInput), sha256: sha256(legacyInput), sourceHash: sha256(legacyInput) });
  receipt.files.sort(byPath);
  return writeReceipt(root, receipt);
}

test("a snapshot from an older allowlist fails by default and passes against its own receipt", () => fixture(root => {
  const receipt = legacySnapshot(root);
  assert.ok(!allowedFiles("public").includes(legacyInput));
  assert.notDeepEqual(receipt.files.map(file => file.path), allowedFiles("public"));
  assert.throws(() => verifyContext(root), /Inventario no autorizado/);
  assert.throws(() => verifyContext(root, { inventory: "current" }), /Inventario no autorizado/);
  assert.equal(verifyContext(root, { inventory: "receipt" }).contextDigest, receipt.contextDigest);
}));

test("receipt mode keeps rejecting extra, tampered, unordered, duplicated or self-listed inventories", async t => {
  const cases = [
    ["extra file", /Archivos extra o faltantes/, root => fs.writeFileSync(path.join(root, "unexpected.txt"), "unexpected")],
    ["missing file", /no such file|ENOENT/, (root, receipt) => fs.rmSync(path.join(root, ...receipt.files[0].path.split("/")))],
    ["altered hash, same size", /Hash de entrada incompatible/, (root, receipt) => {
      fs.writeFileSync(path.join(root, ...receipt.files[0].path.split("/")), "X".repeat(receipt.files[0].bytes));
    }],
    ["unordered list", /desordenado/, (root, receipt) => {
      [receipt.files[0], receipt.files[1]] = [receipt.files[1], receipt.files[0]];
      writeReceipt(root, receipt);
    }],
    ["duplicated entry", /duplicados/, (root, receipt) => {
      receipt.files.splice(1, 0, { ...receipt.files[0] });
      writeReceipt(root, receipt);
    }],
    ["build-context.json listed", /inventariarse/, (root, receipt) => {
      receipt.files.push({ path: "build-context.json", bytes: 1, sha256: "a".repeat(64), sourceHash: "a".repeat(64) });
      receipt.files.sort(byPath);
      writeReceipt(root, receipt);
    }],
    ["empty inventory", /vacío/, (root, receipt) => {
      receipt.files = [];
      writeReceipt(root, receipt);
    }],
    ["incoherent digest", /Digest del contexto incompatible/, (root, receipt) => {
      receipt.provenance.baseCommit = "b".repeat(40);
      fs.writeFileSync(path.join(root, "build-context.json"), JSON.stringify(receipt));
    }],
  ];
  for (const [name, expected, tamper] of cases) await t.test(name, () => fixture(root => {
    const receipt = legacySnapshot(root);
    assert.doesNotThrow(() => verifyContext(root, { inventory: "receipt" }));
    tamper(root, receipt);
    assert.throws(() => verifyContext(root, { inventory: "receipt" }), expected);
  }));
});

test("the default inventory mode stays strict and only refresh uses the receipt inventory", () => fixture(root => {
  legacySnapshot(root);
  for (const options of [undefined, {}, { dependencies: true }, { dependencies: true, applicationLock: true }]) {
    assert.throws(() => verifyContext(root, options), /Inventario no autorizado/);
  }
  assert.throws(() => verifySourceContext(root, root), /Inventario no autorizado/);
  assert.throws(() => verifyContext(root, { inventory: "anything" }), /Modo de inventario no autorizado/);
  const uses = Object.fromEntries(["scripts/app.mjs", "scripts/container-build.mjs", "scripts/ci/source.mjs", "scripts/prepare-container-context.mjs"]
    .map(file => [file, (fs.readFileSync(file, "utf8").match(/inventory:\s*"receipt"/g) ?? []).length]));
  assert.deepEqual(uses, { "scripts/app.mjs": 0, "scripts/container-build.mjs": 0, "scripts/ci/source.mjs": 0, "scripts/prepare-container-context.mjs": 1 });
}));

test("container build rejects contradictory profile or source before generating any output", () => fixture(root => {
  populate(root);
  const script = fileURLToPath(new URL("../scripts/container-build.mjs", import.meta.url));
  const env = { ...process.env, APP_CONTAINER_BUILD: "1", NODE_ENV: "production", APP_ENV: "local", APP_BUILD_PROFILE: "public", APP_ORIGIN: "http://127.0.0.1:3182", APP_SOURCE_REVISION: "a".repeat(40) };
  for (const override of [{ APP_BUILD_PROFILE: "review" }, { APP_SOURCE_REVISION: "b".repeat(40) }]) {
    const result = spawnSync(process.execPath, [script], { cwd: root, env: { ...env, ...override }, encoding: "utf8" });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Construcción rechazada/);
    assert.ok(!fs.existsSync(path.join(root, ".app-build")));
  }
}));

test("traversal, symlinks and junctions are rejected", () => fixture(root => {
  fs.writeFileSync(path.join(root, "file.txt"), "fixture");
  for (const relative of ["../file.txt", "/file.txt", "C:/file.txt", "a\\file.txt", "a/../file.txt"]) assert.throws(() => safeFile(root, relative));
  fs.mkdirSync(path.join(root, "directory"));
  // Directory junctions are available without Windows symlink privileges.
  fs.symlinkSync(path.join(root, "directory"), path.join(root, "linked"), process.platform === "win32" ? "junction" : "dir");
  fs.writeFileSync(path.join(root, "directory/file.txt"), "fixture");
  assert.throws(() => safeFile(root, "linked/file.txt"));
}));

test("concurrent preparations and unowned staging collisions fail closed", () => fixture(root => {
  const first = acquireStagingLock(root, "public");
  try { assert.throws(() => acquireStagingLock(root, "public")); }
  finally { first.release(); }
  fs.writeFileSync(path.join(root, ".container-context/.owner.json"), JSON.stringify({ owner: "someone-else" }));
  assert.throws(() => acquireStagingLock(root, "review"));
}));
