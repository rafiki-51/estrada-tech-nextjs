// Bootstrap input-integrity regressions only; no Docker, network or credentials.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { sha256 } from "../scripts/ci/gates.mjs";
import { stageImageInputs } from "../scripts/ci/image-context.mjs";

function fixture() {
  const parent = path.resolve(".container-evidence");
  fs.mkdirSync(parent, { recursive: true });
  const root = fs.mkdtempSync(path.join(parent, "input-integrity-test-"));
  const assetsRoot = path.join(root, "assets"), context = path.join(root, "context");
  fs.mkdirSync(path.join(assetsRoot, "packages"), { recursive: true }); fs.mkdirSync(context);
  const bytes = Buffer.from("synthetic nonexecutable bytes");
  for (const name of ["rootfs.tar.gz", "node", "docker", "trivy", "buildx", "packages/libc6.deb"]) fs.writeFileSync(path.join(assetsRoot, name), bytes);
  const hash = sha256(bytes);
  const lock = { status: "AUTHENTICATED", rootfsSha256: hash, removePackages: ["apt", "libapt-pkg6.0t64"],
    profiles: { control: ["libc6"] }, packages: [{ package: "libc6", file: "libc6.deb", sha256: hash }] };
  const inputs = { status: "OWNER_APPROVED_AUTHENTICATED_INPUTS", rootfs: { sha256: hash }, node: { sha256: hash }, docker: { sha256: hash } };
  const tools = { binaries: Object.fromEntries(["docker", "trivy", "buildx"].map(name => [name, { status: "VERIFIED", sha256: hash }])) };
  const args = () => { const lockBytes = Buffer.from(JSON.stringify(lock)); inputs.packageLockSha256 = sha256(lockBytes); return { context, assetsRoot, profile: "control", inputs, tools, lockBytes }; };
  return { args, root, lock, assetsRoot, context };
}

test("bootstrap stages only the frozen package bytes and records purge", () => {
  const f = fixture(), result = stageImageInputs(f.args());
  assert.deepEqual(result.inputReceipt.removePackages, ["apt", "libapt-pkg6.0t64"]);
  assert.ok(fs.existsSync(path.join(f.context, "packages/libc6.deb")));
});

test("modified local package is rejected despite an unchanged lock", () => {
  const f = fixture(); fs.appendFileSync(path.join(f.assetsRoot, "packages/libc6.deb"), "tamper");
  assert.throws(() => stageImageInputs(f.args()), /Authenticated input changed/);
});

test("package lock cannot override the reviewed runtime purge", () => {
  const f = fixture(); f.lock.removePackages = [];
  assert.throws(() => stageImageInputs(f.args()), /Runtime purge must match/);
});
