import fs from "node:fs";
import assert from "node:assert/strict";
import { spawn, fork } from "node:child_process";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import { inspectArtifact } from "../scripts/inspect-artifact.mjs";

const env = { ...process.env, NEXT_TELEMETRY_DISABLED: "1" };
for (const key of ["APP_ENV", "APP_BUILD_PROFILE", "APP_ORIGIN", "NODE_ENV", "VERCEL", "VERCEL_ENV", "VERCEL_URL"]) delete env[key];
const report = [];
function command(args) {
  const child = spawn(process.execPath, ["scripts/app.mjs", ...args], { env, stdio: ["ignore", "pipe", "pipe"] });
  let output = "";
  child.stdout.on("data", data => output += data);
  child.stderr.on("data", data => output += data);
  return { child, result: once(child, "exit").then(([code]) => ({ code, output })) };
}

// A rejected configuration must neither modify nor invalidate a completed artifact.
const before = fs.readFileSync(".app-build/manifest.json", "utf8");
const invalid = await command(["build", "--env=prd", "--profile=review", "--origin=https://estradatechsolutions.com"]).result;
assert.equal(invalid.code, 1);
assert.equal(fs.readFileSync(".app-build/manifest.json", "utf8"), before);
assert.ok(fs.existsSync(".app-build/ready.json"));
report.push({ test: "invalid configuration preserves preceding valid artifact", result: "passed" });

// Deliberately damage only a newly generated, ignored file to exercise a REAL Next build failure.
const failed = command(["build", "--env=local", "--profile=review", "--origin=http://127.0.0.1:3000"]);
let injected = false;
for (let attempt = 0; attempt < 500; attempt++) {
  if (failed.child.exitCode !== null) break;
  if (fs.existsSync(".app-build/content.ts") && !fs.existsSync(".app-build/ready.json")) {
    const manifest = JSON.parse(fs.readFileSync(".app-build/manifest.json", "utf8"));
    if (manifest.profile === "review" && manifest.appEnv === "local") {
      fs.appendFileSync(".app-build/content.ts", "\nexport const deliberatelyBroken: = ;\n");
      injected = true;
      break;
    }
  }
  await delay(10);
}
assert.ok(injected);
const failure = await failed.result;
assert.equal(failure.code, 1);
assert.match(failure.output, /deliberatelyBroken|Parsing ecmascript source code failed|Type expected/);
assert.ok(!fs.existsSync(".app-build/ready.json"));
const failedStart = await command(["start"]).result;
assert.equal(failedStart.code, 1);
assert.ok(!failedStart.output.includes("Ready in"));
report.push({ test: "real failed build has no ready marker and cannot start", result: "passed" });

// A controlled interruption must not turn an incomplete build into a ready artifact.
const interrupted = fork("scripts/app.mjs", ["build", "--env=local", "--profile=public", "--origin=http://127.0.0.1:3000"], { env, stdio: ["ignore", "pipe", "pipe", "ipc"] });
const interruptedExit = once(interrupted, "exit");
interrupted.stdout.resume();
interrupted.stderr.resume();
let prepared = false;
for (let attempt = 0; attempt < 500; attempt++) {
  if (interrupted.exitCode !== null) break;
  if (fs.existsSync(".app-build/content.ts") && !fs.existsSync(".app-build/ready.json")) {
    const manifest = JSON.parse(fs.readFileSync(".app-build/manifest.json", "utf8"));
    if (manifest.profile === "public" && manifest.appEnv === "local") { prepared = true; break; }
  }
  await delay(10);
}
assert.ok(prepared);
interrupted.send("stop");
await interruptedExit;
assert.ok(!fs.existsSync(".app-build/ready.json"));
assert.equal((await command(["start"]).result).code, 1);
report.push({ test: "interrupted build cannot start", result: "passed" });

const recovery = await command(["build", "--env=local", "--profile=public", "--origin=http://127.0.0.1:3000"]).result;
assert.equal(recovery.code, 0, recovery.output.slice(-4000));
report.push({ test: "public build after failed review is clean", result: "passed", artifact: inspectArtifact() });

// Existing output is protected even while the other process is still BUILDING.
const building = command(["build", "--env=local", "--profile=public", "--origin=http://127.0.0.1:3000"]);
for (let attempt = 0; attempt < 500 && !fs.existsSync(".app-build.lock/owner.json"); attempt++) await delay(10);
assert.ok(fs.existsSync(".app-build.lock/owner.json"));
const concurrent = await command(["build", "--env=local", "--profile=review", "--origin=http://127.0.0.1:3000"]).result;
assert.equal(concurrent.code, 1);
assert.match(concurrent.output, /otro proceso/);
const completed = await building.result;
assert.equal(completed.code, 0, completed.output.slice(-4000));
report.push({ test: "simultaneous build is rejected", result: "passed" });

// npm run dev delegates to this exact command; only its port is overridden for isolation.
const dev = fork("scripts/app.mjs", ["dev", "--port=3198"], { env, stdio: ["ignore", "pipe", "pipe", "ipc"] });
const exited = once(dev, "exit");
let output = "";
dev.stdout.on("data", data => output += data);
dev.stderr.on("data", data => output += data);
try {
  for (let attempt = 0; attempt < 150 && !output.includes("Ready in") && dev.exitCode === null; attempt++) await delay(100);
  assert.match(output, /127\.0\.0\.1:3198/);
  assert.match(output, /Ready in/);
  const config = JSON.parse(fs.readFileSync(".app-build/manifest.json", "utf8"));
  assert.equal(config.appEnv, "local");
  assert.equal(config.profile, "review");
  const response = await fetch("http://127.0.0.1:3198/projects");
  assert.equal(response.status, 200);
  assert.ok((await response.text()).includes("RafaPet"));
  assert.equal(response.headers.get("x-robots-tag"), "noindex, nofollow");
  report.push({ test: "development defaults and loopback startup", result: "passed" });
} finally { dev.send("stop"); await exited; }

// Leave a usable public local artifact; no test server remains running.
const final = await command(["build", "--env=local", "--profile=public", "--origin=http://127.0.0.1:3000"]).result;
assert.equal(final.code, 0, final.output.slice(-4000));
report.push({ test: "final public artifact", result: "passed", artifact: inspectArtifact() });
fs.writeFileSync(".app-build/lifecycle-report.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
