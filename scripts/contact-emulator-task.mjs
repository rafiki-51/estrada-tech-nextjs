import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const test = process.argv[2] === "--test";
if (process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8280" || process.env.CONTACT_FIRESTORE_PROJECT !== "demo-estrada-contact") throw new Error("Emulator required; no cloud fallback");
const args = test ? ["--test", ...(process.env.CONTACT_TEST_PATTERN ? [`--test-name-pattern=${process.env.CONTACT_TEST_PATTERN}`] : []), "tests/contact-backend.integration.mjs", "tests/contact-admin.integration.mjs", "tests/contact-notification.integration.mjs", "tests/contact-notification-batch.integration.mjs"] : ["scripts/app.mjs", "dev", "--env=local", "--profile=review", "--origin=http://127.0.0.1:3184", "--port=3184", "--host=127.0.0.1"];
const child = spawn(process.execPath, args, { cwd: root, env: process.env, stdio: "inherit", windowsHide: true });
// Windows: the child receives Ctrl+C from the console; kill() would skip its cleanup.
process.on("SIGINT", () => { if (process.platform !== "win32") child.kill("SIGINT"); });
process.on("SIGTERM", () => child.kill("SIGTERM"));
child.on("exit", code => { process.exitCode = code ?? 1; });
