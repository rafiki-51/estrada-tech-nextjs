// Policy and executables are fixed inside the control image, not /workspace.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { sha256 } from "./gates.mjs";
import { cloudIo, metadataToken } from "./cloud-io.mjs";
import { project, verifyRuntime } from "./runtime-policy.mjs";
import { buildCandidate } from "./source.mjs";
import { inspectOci } from "./archive.mjs";
import { scanCandidate } from "./scanner.mjs";
import { publishCandidate } from "./publisher.mjs";

export function verifiedExecutor(policy) {
  return (name, args) => {
    assert.ok(["buildx", "trivy"].includes(name));
    const pin = policy.binaries[name]; assert.match(pin?.sha256 ?? "", /^[a-f0-9]{64}$/);
    const binary = "/usr/local/bin/" + name;
    const executable = name === "buildx" ? "/usr/local/bin/docker" : binary;
    const verifiedFile = name === "buildx" ? "/usr/local/lib/docker/cli-plugins/docker-buildx" : binary;
    assert.equal(sha256(fs.readFileSync(verifiedFile)), pin.sha256, "Executable bytes not verified");
    if (name === "buildx") assert.equal(sha256(fs.readFileSync(executable)), policy.binaries.docker.sha256);
    const r = spawnSync(executable, name === "buildx" ? ["buildx", ...args] : args, { cwd: "/tmp", shell: false, timeout: name === "trivy" ? 360000 : 900000,
      maxBuffer: 16 * 1024 ** 2, encoding: "utf8", env: { PATH: "/usr/local/bin:/usr/bin:/bin", HOME: "/tmp", DOCKER_HOST: "unix:///var/run/docker.sock" } });
    assert.equal(r.status, 0, `${name} failed; output withheld`);
  };
}
export async function run(kind, { policy, env = process.env, io, execute, inspect = inspectOci, scan = scanCandidate, work, sourceRoot = "/workspace" }) {
  assert.ok(["source", "publisher"].includes(kind));
  assert.equal(policy.status, "VERIFIED_DEPENDENCIES", "Control dependencies not verified");
  assert.match(env.EE_BUILD_ID ?? "", /^[A-Za-z0-9-]+$/);
  const build = await io.build(env.EE_BUILD_ID);
  const trigger = await io.trigger(build.buildTriggerId);
  const control = verifyRuntime(build, trigger, kind, policy);
  if (kind === "source") return buildCandidate({ root: sourceRoot, work, build, policy, io, execute, inspect });
  return publishCandidate({ build, control, policy, io, work, inspect, scan: args => scan({ ...args, execute }) });
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    assert.equal(process.argv.length, 3);
    const root = path.dirname(fileURLToPath(import.meta.url));
    const policy = JSON.parse(fs.readFileSync(path.join(root, "runtime-policy.json"), "utf8"));
    assert.equal(policy.status, "VERIFIED_DEPENDENCIES", "Control dependencies not verified");
    assert.equal(process.platform, "linux");
    const token = await metadataToken();
    const work = fs.mkdtempSync(path.join(os.tmpdir(), "estrada-ci-"));
    const result = await run(process.argv[2], { policy, io: cloudIo({ token }), execute: verifiedExecutor(policy), work });
    console.log(JSON.stringify({ project, ...result }));
  } catch { console.error("CI execution blocked: configuration, validation or service failure; untrusted details withheld"); process.exitCode = 1; }
}
