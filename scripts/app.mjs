import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { spawn, execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { resolveConfig, assertCoherent } from "./app-config.mjs";
import { validateArtifact, createReady } from "./artifact-validation.mjs";
import { verifyContext } from "./container-context.mjs";

const require = createRequire(import.meta.url);
const { loadEnvConfig } = require("@next/env");
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(root);
const command = process.argv[2];
const args = Object.fromEntries(process.argv.slice(3).map(arg => {
  const match = /^--(env|profile|origin|port|host)=(.+)$/.exec(arg);
  if (!match) throw new Error("Argumento no reconocido; utilice --env=, --profile=, --origin=, --port= o --host=");
  return [match[1], match[2]];
}));
if (!["dev", "build", "start"].includes(command)) throw new Error("Comando esperado: dev, build o start");
loadEnvConfig(root, command === "dev");
for (const [arg, key] of Object.entries({ env: "APP_ENV", profile: "APP_BUILD_PROFILE", origin: "APP_ORIGIN" })) {
  if (args[arg] !== undefined) process.env[key] = args[arg];
}
const generated = path.join(root, ".app-build");
const output = path.join(root, ".app-next");
const lock = path.join(root, ".app-build.lock");
let ownsLock = false;
let child;
let stopping = false;

export function acquireLock() {
  try { fs.mkdirSync(lock); ownsLock = true; }
  catch { throw new Error("Hay otro proceso de aplicación/build o un bloqueo residual (.app-build.lock). No se modificó su salida. Consulte MIGRACION-GCP.md."); }
  fs.writeFileSync(path.join(lock, "owner.json"), JSON.stringify({ pid: process.pid, command }));
}
function cleanup() {
  if (ownsLock) { fs.rmSync(lock, { recursive: true }); ownsLock = false; }
}
function read(name) { return JSON.parse(fs.readFileSync(path.join(generated, name), "utf8")); }
function removeGenerated(target) {
  if (![generated, output].includes(target) || path.dirname(path.resolve(target)) !== root) throw new Error("Destino de limpieza fuera del workspace");
  if (fs.existsSync(target) && fs.lstatSync(target).isSymbolicLink()) throw new Error("No se elimina una salida que sea un enlace o junction");
  fs.rmSync(target, { recursive: true, force: true });
}
function runNext(parameters) {
  return new Promise((resolve, reject) => {
    child = spawn(process.execPath, [require.resolve("next/dist/bin/next"), ...parameters], { cwd: root, env: process.env, stdio: "inherit" });
    child.once("error", reject);
    child.once("exit", (code, signal) => {
      child = undefined;
      if (code === 0 || stopping) resolve();
      else reject(new Error(`Next finalizó sin éxito (${code ?? signal})`));
    });
  });
}
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => {
  stopping = true;
  if (child) child.kill(signal);
  else { cleanup(); process.exit(1); }
});
process.on("exit", cleanup);
// IPC permits an owning local test/automation process to stop this instance cleanly.
process.on("message", message => { if (message === "stop" && child) { stopping = true; child.kill("SIGTERM"); } });

try {
  acquireLock();
  if (command === "dev") {
    process.env.APP_ENV ??= "local";
    process.env.APP_BUILD_PROFILE ??= "review";
    process.env.APP_ORIGIN ??= `http://127.0.0.1:${args.port ?? "3000"}`;
  }
  if (command === "start") {
    const manifest = read("manifest.json");
    if (manifest.appEnv === "local") {
      process.env.APP_ENV ??= manifest.appEnv;
      process.env.APP_BUILD_PROFILE ??= manifest.profile;
      process.env.APP_ORIGIN ??= manifest.origin;
    }
    const config = resolveConfig(process.env);
    assertCoherent(manifest, config);
    validateArtifact(root, process.env);
    const host = args.host ?? (config.appEnv === "local" ? "127.0.0.1" : "0.0.0.0");
    if (!["127.0.0.1", "0.0.0.0"].includes(host) || (config.appEnv === "local" && host !== "127.0.0.1")) throw new Error("Host incompatible; local solo admite loopback");
    await runNext(["start", "--hostname", host, "--port", args.port ?? process.env.PORT ?? "3000"]);
  } else {
    const config = resolveConfig(process.env);
    const context = process.env.APP_CONTAINER_BUILD === "1" ? verifyContext(root, { dependencies: true, applicationLock: true }) : undefined;
    if (context) assertCoherent(context.config, config);
    if (command === "dev" && config.appEnv !== "local") throw new Error("next dev solo se admite para APP_ENV=local");
    // Both paths are fixed children of this workspace; never delete caller-supplied paths.
    removeGenerated(generated);
    removeGenerated(output);
    fs.mkdirSync(generated);
    let projects = [];
    if (config.profile === "review") {
      const ts = require("typescript");
      const source = ts.transpileModule(fs.readFileSync("src/content/project-candidates.ts", "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
      const record = { exports: {} };
      vm.runInNewContext(source, { exports: record.exports, module: record, require: name => { if (name !== "server-only") throw new Error("Importación editorial no autorizada"); return {}; } });
      projects = JSON.parse(JSON.stringify(record.exports.projectCandidates)).filter(project => project.selection !== "excluded");
      if (projects.length !== 9 || projects.some(project => project.publication !== "draft")) throw new Error("Inventario de revisión distinto del autorizado");
    }
    // No public projects are editorially approved. Public builds do not even read the private inventory.
    let revision = "unknown";
    if (context) revision = context.provenance.baseCommit;
    else try { revision = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { /* source archives need not include .git */ }
    const { createHash } = await import("node:crypto");
    const provenance = context ? { ...context.provenance, contextDigest: context.contextDigest } : undefined;
    const artifactId = createHash("sha256").update(JSON.stringify({ config, revision, projects, provenance })).digest("hex");
    const manifest = { ...config, revision, artifactId, ...(provenance ? { provenance } : {}) };
    fs.writeFileSync(path.join(generated, "manifest.json"), JSON.stringify(manifest, null, 2));
    fs.writeFileSync(path.join(generated, "config.ts"), `import "server-only";\nexport const appConfig: { schemaVersion: number; appEnv: "local" | "dev" | "prd"; profile: "review" | "public"; origin: string; indexable: boolean; vercel: boolean; revision: string; artifactId: string } = ${JSON.stringify({ ...config, revision, artifactId })};\n`);
    fs.writeFileSync(path.join(generated, "content.ts"), `import "server-only";\nimport type { Project } from "@/types/project";\nexport const projects: readonly Project[] = ${JSON.stringify(projects)};\n`);
    await runNext(command === "dev" ? ["dev", "--hostname", "127.0.0.1", "--port", args.port ?? "3000"] : ["build"]);
    if (command === "build" && !stopping) fs.writeFileSync(path.join(generated, "ready.json"), JSON.stringify(createReady(root, manifest)));
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  cleanup();
  if (process.connected) process.disconnect();
}
