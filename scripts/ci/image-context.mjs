// Owner-local context preparation. No network, build, credentials or cloud calls.
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { sha256 } from "./gates.mjs";
import { safeFile } from "../container-context.mjs";

export function stageImageInputs({ context, assetsRoot, profile, inputs, tools, lockBytes }) {
  assert.ok(["control", "buildkit"].includes(profile));
  assert.equal(inputs.status, "OWNER_APPROVED_AUTHENTICATED_INPUTS");
  assert.equal(sha256(lockBytes), inputs.packageLockSha256, "Package lock changed");
  const lock = JSON.parse(lockBytes);
  assert.equal(lock.status, "AUTHENTICATED");
  assert.equal(lock.rootfsSha256, inputs.rootfs.sha256);
  assert.deepEqual(lock.removePackages, ["apt", "libapt-pkg6.0t64"], "Runtime purge must match reviewed recipes");
  const put = (relative, bytes) => {
    const target = path.join(context, relative);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, bytes, { flag: "wx" });
  };
  const asset = (name, hash, output = "assets/" + name) => {
    assert.match(hash ?? "", /^[a-f0-9]{64}$/);
    const bytes = fs.readFileSync(safeFile(assetsRoot, name));
    assert.equal(sha256(bytes), hash, `Authenticated input changed: ${name}`);
    put(output, bytes);
  };
  asset("rootfs.tar.gz", inputs.rootfs.sha256, "rootfs.tar.gz");
  if (profile === "control") {
    asset("node", inputs.node.sha256);
    for (const name of ["docker", "trivy", "buildx"]) {
      assert.equal(tools.binaries[name].status, "VERIFIED");
      asset(name, tools.binaries[name].sha256);
    }
    assert.equal(tools.binaries.docker.sha256, inputs.docker.sha256);
  } else {
    for (const name of ["buildkitd", "buildctl"]) {
      const pin = tools.buildkitBinaryArchive.binaries.find(p => p.member === "bin/" + name);
      asset(name, pin.sha256);
    }
    asset("buildkit-runc", inputs.buildkitRunc.sha256);
  }
  for (const name of lock.profiles[profile]) {
    assert.match(name, /^[a-z0-9][a-z0-9+.-]*$/);
    const entry = lock.packages.find(p => p.package === name);
    assert.equal(entry.file, name + ".deb");
    asset("packages/" + entry.file, entry.sha256, "packages/" + entry.file);
  }
  return { put, inputReceipt: { inputs, packageLockSha256: sha256(lockBytes), removePackages: lock.removePackages,
    packages: lock.packages.filter(p => lock.profiles[profile].includes(p.package)) } };
}

export function inventoryContext(context, provenance) {
  const files = [];
  const visit = directory => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      assert.ok(!entry.isSymbolicLink(), "Symlink in build context");
      const absolute = path.join(directory, entry.name);
      if (entry.isDirectory()) visit(absolute);
      else {
        assert.ok(entry.isFile());
        const bytes = fs.readFileSync(absolute);
        files.push({ path: path.relative(context, absolute).replaceAll("\\", "/"), bytes: bytes.length, sha256: sha256(bytes) });
      }
    }
  };
  visit(context);
  files.sort((a, b) => a.path.localeCompare(b.path));
  const manifest = { schemaVersion: 1, provenance, files, filesSha256: sha256(JSON.stringify(files)) };
  fs.writeFileSync(path.join(context, "context-inventory.json"), JSON.stringify(manifest, null, 2) + "\n", { flag: "wx" });
  return manifest;
}
