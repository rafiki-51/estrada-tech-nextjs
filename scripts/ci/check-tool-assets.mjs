// Offline hash check only. This NEVER promotes a tool to signature-verified.
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { sha256 } from "./gates.mjs";
export function checkAsset(record, bytes, bundle) {
  assert.match(record.assetSha256 ?? "", /^[a-f0-9]{64}$/);
  assert.equal(sha256(bytes), record.assetSha256, "Official release hash mismatch");
  if (record.bundleSha256) assert.equal(sha256(bundle), record.bundleSha256, "Signature bundle hash mismatch");
  return { version: record.version, assetSha256: record.assetSha256, status: "HASH_MATCHED_ONLY", signatureVerified: false };
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    assert.equal(process.argv.length, 4, "Usage: check-tool-assets.mjs name downloaded-assets-directory");
    const candidates = JSON.parse(fs.readFileSync(new URL("../../security/tool-candidates.json", import.meta.url)));
    const record = candidates[process.argv[2]]; assert.ok(record?.asset && !record.asset.includes("/"));
    const root = fs.realpathSync(process.argv[3]);
    const read = name => { const p = path.join(root, name); assert.ok(!fs.lstatSync(p).isSymbolicLink()); return fs.readFileSync(p); };
    console.log(JSON.stringify(checkAsset(record, read(record.asset), record.bundleSha256 ? read(record.asset + ".sigstore.json") : undefined)));
  } catch { console.error("Tool hash verification blocked; no tool was executed or installed"); process.exitCode = 1; }
}
