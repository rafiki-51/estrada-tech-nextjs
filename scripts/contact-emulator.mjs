import fs from "node:fs";
import path from "node:path";
import net from "node:net";
import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tools = path.join(root, ".container-evidence/contact-tools");
const cli = path.join(tools, "node_modules/firebase-tools/lib/bin/firebase.js");
const mode = process.argv[2] ?? "--dev";
if (!["--dev", "--test"].includes(mode)) throw new Error("Use --dev or --test");
if (!fs.existsSync(cli)) throw new Error("Prepare the approved isolated firebase-tools@15.39.0 first; no automatic installation.");
const cliVersion = JSON.parse(fs.readFileSync(path.join(tools, "node_modules/firebase-tools/package.json"))).version;
if (cliVersion !== "15.39.0") throw new Error("Unexpected emulator launcher version");
for (const port of [8280, 4404, 4504, 9150]) await new Promise((resolve, reject) => {
  const server = net.createServer();
  server.once("error", () => reject(new Error(`Local emulator port ${port} unavailable; no existing service was stopped.`)));
  server.listen(port, "127.0.0.1", () => server.close(resolve));
});
const config = path.join(tools, "firebase.contact.json");
fs.copyFileSync(path.join(root, "tests/fixtures/contact-firestore.rules"), path.join(tools, "contact-firestore.rules"));
fs.writeFileSync(config, JSON.stringify({
  firestore: { rules: "contact-firestore.rules" },
  emulators: { firestore: { host: "127.0.0.1", port: 8280 }, hub: { host: "127.0.0.1", port: 4404 }, logging: { host: "127.0.0.1", port: 4504 }, ui: { enabled: false }, singleProjectMode: true },
}));
const secret = path.join(tools, "local-contact-hmac.key");
if (!fs.existsSync(secret)) fs.writeFileSync(secret, randomBytes(32).toString("base64"), { flag: "wx", mode: 0o600 });
const env = { ...process.env, CONTACT_BACKEND: "emulator", CONTACT_FIRESTORE_PROJECT: "demo-estrada-contact", FIRESTORE_EMULATOR_HOST: "127.0.0.1:8280", CONTACT_HMAC_KEY: fs.readFileSync(secret, "utf8"), FIREBASE_EMULATORS_PATH: path.join(tools, "emulator-cache"), CI: "true", NEXT_TELEMETRY_DISABLED: "1", FIREBASE_CLI_DISABLE_USAGE_REPORTING: "true", FIREBASE_CLI_DISABLE_UPDATE_CHECK: "true" };
for (const key of ["GOOGLE_APPLICATION_CREDENTIALS", "GOOGLE_IMPERSONATE_SERVICE_ACCOUNT", "CLOUDSDK_AUTH_IMPERSONATE_SERVICE_ACCOUNT"]) delete env[key];
env.GCLOUD_PROJECT = env.GOOGLE_CLOUD_PROJECT = "demo-estrada-contact";
const javaRoot = path.join(tools, "java");
if (fs.existsSync(javaRoot)) {
  const folder = fs.readdirSync(javaRoot).find(name => fs.existsSync(path.join(javaRoot, name, "bin/java.exe")));
  if (folder) { env.JAVA_HOME = path.join(javaRoot, folder); env.PATH = `${path.join(env.JAVA_HOME, "bin")}${path.delimiter}${env.PATH ?? ""}`; }
}
const command = `"${process.execPath}" "${path.join(root, "scripts/contact-emulator-task.mjs")}" ${mode}`;
const child = spawn(process.execPath, [cli, "emulators:exec", "--only", "firestore", "--project", "demo-estrada-contact", "--config", config, command], { cwd: tools, env, stdio: "inherit", windowsHide: true });
// On Windows the console already delivers Ctrl+C to the child, and kill() would
// terminate it before its own cleanup. Keep the listener: it makes us wait for exit.
process.on("SIGINT", () => { if (process.platform !== "win32") child.kill("SIGINT"); });
process.on("SIGTERM", () => child.kill("SIGTERM"));
child.on("error", error => { console.error(error.message); process.exitCode = 1; });
child.on("exit", code => { process.exitCode = code ?? 1; });
