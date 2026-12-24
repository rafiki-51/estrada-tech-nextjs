import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { resolveConfig } from "./app-config.mjs";
import { sha256 } from "./artifact-validation.mjs";
import { allowedFiles, safeFile, sourcePath, contextOwner, contextDigest, verifyContext } from "./container-context.mjs";
import { publishedContextBytes, publishedContextFile } from "./project-content.mjs";

export function acquireStagingLock(root, profile) {
  allowedFiles(profile);
  if (fs.lstatSync(root).isSymbolicLink() || fs.realpathSync(root).toLowerCase() !== path.resolve(root).toLowerCase()) throw new Error("Raíz de staging enlazada no autorizada");
  const base = path.join(path.resolve(root), ".container-context");
  if (!fs.existsSync(base)) {
    fs.mkdirSync(base);
    fs.writeFileSync(path.join(base, ".owner.json"), JSON.stringify({ owner: contextOwner }));
  }
  if (fs.lstatSync(base).isSymbolicLink() || JSON.parse(fs.readFileSync(path.join(base, ".owner.json"), "utf8")).owner !== contextOwner) throw new Error("Colisión inesperada con el staging");
  const lock = path.join(base, `.${profile}.lock`);
  try { fs.mkdirSync(lock); } catch { throw new Error("Preparación concurrente o bloqueo residual; no se modifica el contexto"); }
  fs.writeFileSync(path.join(lock, "owner.json"), JSON.stringify({ owner: contextOwner, pid: process.pid }));
  return { base, release: () => {
    if (path.dirname(lock) !== base || fs.lstatSync(lock).isSymbolicLink()) throw new Error("Lock fuera del staging autorizado");
    fs.rmSync(lock, { recursive: true });
  } };
}

export function prepareContext(root, config, { refresh = false } = {}) {
  const sourceRoot = path.resolve(root);
  const { base, release } = acquireStagingLock(sourceRoot, config.profile);
  const target = path.join(base, config.profile);
  let temporary;
  try {
    if (fs.existsSync(target)) {
      if (!refresh) throw new Error("Colisión con contexto existente; no se sobrescribe");
      // Refresh only an intact snapshot created by this tool. It is checked against its own
      // receipt (owner, configuration, digest, sizes, hashes, no extra or missing files), not
      // against HEAD's allowlist, so a changed allowlist does not block retiring it. It is
      // never built: the new context below is verified strictly against HEAD.
      verifyContext(target, { inventory: "receipt" });
    }
    const files = allowedFiles(config.profile);
    const git = args => execFileSync("git", args, { cwd: sourceRoot, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trimEnd();
    const baseCommit = git(["rev-parse", "HEAD"]);
    const branch = git(["branch", "--show-current"]);
    const status = git(["-c", "core.quotepath=false", "status", "--porcelain=v1", "--untracked-files=all"]);
    const entries = status ? status.split(/\r?\n/).map(line => ({ state: line.slice(0, 2), file: line.slice(3) })) : [];
    const provenance = {
      baseCommit, branch, workingTreeDirty: Boolean(status),
      includedNewFiles: entries.filter(entry => entry.state === "??" && files.includes(entry.file)).map(entry => entry.file).sort(),
      includedModifiedFiles: entries.filter(entry => entry.state !== "??" && files.includes(entry.file)).map(entry => entry.file).sort(),
    };
    temporary = path.join(base, `.tmp-${config.profile}-${randomUUID()}`);
    fs.mkdirSync(temporary);
    const records = [];
    for (const relative of files) {
      const bytes = fs.readFileSync(safeFile(sourceRoot, sourcePath(relative)));
      // PUBLIC receives a derived file with the approved published records only; the
      // inventory itself never enters its context. Generation repeats the cross-check.
      const staged = relative === publishedContextFile ? publishedContextBytes(sourceRoot)
        : relative === ".dockerignore" && config.profile === "review"
          ? Buffer.concat([bytes, Buffer.from("\n# REVIEW local: única excepción editorial autorizada\n!src/content/project-candidates.ts\n")]) : bytes;
      const destination = path.join(temporary, ...relative.split("/"));
      fs.mkdirSync(path.dirname(destination), { recursive: true });
      fs.writeFileSync(destination, staged, { flag: "wx" });
      records.push({ path: relative, bytes: staged.length, sha256: sha256(staged), sourceHash: sha256(bytes) });
    }
    const receipt = { owner: contextOwner, schemaVersion: 1, config, provenance, files: records };
    receipt.contextDigest = contextDigest(receipt);
    fs.writeFileSync(path.join(temporary, "build-context.json"), JSON.stringify(receipt, null, 2));
    verifyContext(temporary);
    for (const record of records) if (sha256(fs.readFileSync(safeFile(sourceRoot, sourcePath(record.path)))) !== record.sourceHash) throw new Error("La fuente cambió durante la preparación");
    // The verified previous snapshot is renamed to .previous-<profile>-<uuid> inside the
    // staging directory and kept for audit; nothing is deleted.
    if (fs.existsSync(target)) fs.renameSync(target, path.join(base, `.previous-${config.profile}-${randomUUID()}`));
    fs.renameSync(temporary, target);
    temporary = undefined;
    return { target, profile: config.profile, files: records.length, contextDigest: receipt.contextDigest, provenance };
  } finally {
    // Failed snapshots are retained, never accepted as a completed profile context.
    release();
  }
}

export function verifySourceContext(contextRoot, sourceRoot) {
  const receipt = verifyContext(contextRoot);
  for (const record of receipt.files) {
    if (sha256(fs.readFileSync(safeFile(sourceRoot, sourcePath(record.path)))) !== record.sourceHash) throw new Error("Contexto obsoleto: cambió una entrada del repositorio");
  }
  return receipt;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const args = {};
    for (const value of process.argv.slice(2)) {
      if (value === "--refresh") { args.refresh = true; continue; }
      if (value === "--verify") { args.verify = true; continue; }
      const match = /^--(profile|env|origin)=(.+)$/.exec(value);
      if (!match || args[match[1]] !== undefined) throw new Error("Argumento de preparación inválido");
      args[match[1]] = match[2];
    }
    const config = resolveConfig({ APP_ENV: args.env, APP_BUILD_PROFILE: args.profile, APP_ORIGIN: args.origin });
    const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
    if (args.verify) {
      const receipt = verifySourceContext(path.join(root, ".container-context", config.profile), root);
      const currentCommit = execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
      if (receipt.provenance.baseCommit !== currentCommit || JSON.stringify(receipt.config) !== JSON.stringify(config)) throw new Error("Contexto obsoleto o configuración contradictoria");
      console.log(JSON.stringify({ verified: true, contextDigest: receipt.contextDigest, files: receipt.files.length }));
    } else console.log(JSON.stringify(prepareContext(root, config, { refresh: args.refresh }), null, 2));
  } catch (error) { console.error(`Preparación rechazada: ${error.message}`); process.exitCode = 1; }
}
