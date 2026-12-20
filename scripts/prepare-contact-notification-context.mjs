import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { safeFile } from "./container-context.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const inputs = new Map([
  ["containers/contact-notification/Dockerfile", "Dockerfile"],
  ["containers/contact-notification/.dockerignore", ".dockerignore"],
  ["containers/contact-notification/package.json", "package.json"],
  ["containers/contact-notification/package-lock.json", "package-lock.json"],
  ["scripts/contact-notification-job.mjs", "contact-notification-job.mjs"],
  ["scripts/contact-notification-email.mjs", "contact-notification-email.mjs"],
  ["scripts/contact-notification-event.mjs", "contact-notification-event.mjs"],
]);
const files = [...inputs].map(([source, target]) => [fs.readFileSync(safeFile(root, source)), target]);
const context = fs.mkdtempSync(path.join(os.tmpdir(), "estrada-contact-notification-"));
for (const [bytes, target] of files) {
  fs.writeFileSync(path.join(context, target), bytes, { flag: "wx" });
}
console.log(context);
