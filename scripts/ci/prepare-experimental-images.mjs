// Explicitly experimental: working-tree bytes, blocked policy, no cloud identity.
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { stageImageInputs, inventoryContext } from "./image-context.mjs";
import { safeFile } from "../container-context.mjs";

assert.equal(process.argv.length, 3, "Usage: prepare-experimental-images.mjs isolated-assets-directory");
const root = process.cwd(), assetsRoot = path.resolve(process.argv[2]);
const read = relative => fs.readFileSync(safeFile(root, relative));
const inputs = JSON.parse(read("security/control-inputs.json"));
const tools = JSON.parse(read("security/ci-tools.json"));
const lockBytes = read("security/control-packages.lock.json");
const git = args => { const r = spawnSync("git", args, { encoding: "utf8" }); assert.equal(r.status, 0); return r.stdout.trim(); };
const provenance = { classification: "EXPERIMENTAL_NOT_PROMOTABLE", baseCommit: git(["rev-parse", "HEAD"]),
  workingTreeDirty: true, gitStatus: git(["status", "--porcelain", "--untracked-files=all"]), note: "Exact working-tree code hashes recorded; not attributed solely to baseCommit" };
const base = path.join(root, ".container-context");
fs.mkdirSync(base, { recursive: true }); assert.ok(!fs.lstatSync(base).isSymbolicLink());
const contexts = [];
for (const profile of ["control", "buildkit"]) {
  const context = fs.mkdtempSync(path.join(base, profile + "-experimental-"));
  const { put, inputReceipt } = stageImageInputs({ context, assetsRoot, profile, inputs, tools, lockBytes });
  put("Dockerfile", read("scripts/ci/" + profile + ".Dockerfile"));
  if (profile === "control") {
    const sources = ["scripts/container-context.mjs", "scripts/artifact-validation.mjs", "scripts/app-config.mjs",
      ...["archive", "cloud-io", "gates", "publisher", "run", "runtime-policy", "scanner", "source"].map(n => "scripts/ci/" + n + ".mjs")];
    for (const source of sources) put(source, read(source));
    const policy = JSON.parse(read("scripts/ci/runtime-policy.json"));
    assert.notEqual(policy.status, "VERIFIED_DEPENDENCIES");
    put("scripts/ci/runtime-policy.json", Buffer.from(JSON.stringify(policy, null, 2)));
  } else {
    put("entrypoint.sh", read("scripts/ci/buildkit-entrypoint.sh"));
    put("remount-cgroup.sh", read("scripts/ci/buildkit-remount.sh"));
  }
  put("inputs.json", Buffer.from(JSON.stringify({ ...inputReceipt, provenance }, null, 2)));
  const allow = ["Dockerfile", "rootfs.tar.gz", "packages/", "packages/**", "assets/", "assets/**", "inputs.json",
    ...(profile === "control" ? ["scripts/", "scripts/**"] : ["entrypoint.sh", "remount-cgroup.sh"])];
  put(".dockerignore", Buffer.from("**\n" + allow.map(p => "!" + p).join("\n") + "\n"));
  const inventory = inventoryContext(context, provenance);
  contexts.push({ profile, context, files: inventory.files.length, inventorySha256: inventory.filesSha256 });
}
console.log(JSON.stringify(contexts, null, 2));
