import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import vm from "node:vm";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { z } from "zod";
import * as notificationEmail from "./contact-notification-email.mjs";
import * as notificationEvent from "./contact-notification-event.mjs";

// Local administration only: the target is a fixed loopback emulator with fictitious
// data. Cloud use requires an approved operator identity and a separate review.
const projectId = "demo-estrada-contact";
const emulator = { host: "127.0.0.1", port: 8280 };
// Not an authenticated person: the emulator has no identities.
const performedBy = "local-emulator-operator";

export const help = `Administración local de solicitudes de contacto (solo Firestore Emulator, datos ficticios)

Uso: node scripts/contact-admin.mjs <comando> [opciones]

Consultas
  show           --reference <ref>
  list           --status new|active|closed|spam
  pending        --review commercial|legal|notification
                 notification: en "requests", las que vencen en 30 días o menos con su
                 notificación pendiente; en "notifications", held (liberables), queued
                 (más de 30 minutos en cola), retry, manualReview, suppressed y skipped
                 (las que el Job omite u omitiría, con el motivo)

Operaciones (todas requieren --reference <ref> y --expected-revision <n>)
  interact       --type <tipo> --occurred-at <fecha>
  close          --outcome won|lost|rejected|abandoned   (desde new: rejected o abandoned)
  spam
  reopen         --type <tipo> --occurred-at <fecha>     (posterior al cierre)
  correct-spam   --reason classification_error
  hold-apply     --reason <motivo> --case <referencia opaca, sin datos personales>
  hold-review
  hold-lift
  notification-release   held -> queued
  notification-requeue   manual_review, failed o suppressed -> queued
                 [--accept-duplicate-risk]  exigido si un envío anterior quedó sin
                 confirmar y pasaron 20 horas desde el primer intento. La entrega es
                 al menos una vez: un reenvío puede duplicar el correo.
  notification-confirm   manual_review -> accepted   (envío verificado en el proveedor)
  notification-abandon   manual_review -> failed     (sin envío)

Valores
  <ref>          64 caracteres hexadecimales; se obtiene con list
  <n>            "revision" que devuelve show; si otra operación se adelantó, se rechaza
  <tipo>         communication|meeting|call|proposal|quote
  <fecha>        ISO 8601 con zona horaria, por ejemplo 2026-12-20T15:30:00-06:00
  <motivo>       legal_obligation|legal_dispute|regulatory_request|legal_review
  --operation-id UUID v4 opcional. Para reintentar tras un fallo, repita el comando
                 con el operationId mostrado: no se aplicará dos veces.

Requiere el emulador en ${emulator.host}:${emulator.port}; por ejemplo: npm run dev:contact
No muestra datos personales y no puede eliminar solicitudes.`;

export class CliFailure extends Error {
  constructor(code) { super(code); this.code = code; }
}

/** Rejects any sign of a cloud, production or alternative-credential environment. */
export function assertLocalEnvironment(env) {
  const expected = {
    APP_ENV: "local", APP_BUILD_PROFILE: "review", CONTACT_BACKEND: "emulator", CONTACT_FIRESTORE_PROJECT: projectId,
    GCLOUD_PROJECT: projectId, GOOGLE_CLOUD_PROJECT: projectId, FIRESTORE_EMULATOR_HOST: `${emulator.host}:${emulator.port}`,
  };
  const forbidden = [
    "VERCEL", "VERCEL_ENV", "K_SERVICE", "CLOUD_RUN_JOB", "GOOGLE_APPLICATION_CREDENTIALS", "google_application_credentials",
    "GOOGLE_IMPERSONATE_SERVICE_ACCOUNT", "CLOUDSDK_AUTH_IMPERSONATE_SERVICE_ACCOUNT", "GCE_METADATA_HOST", "GCE_METADATA_IP",
  ];
  if (env.NODE_ENV === "production" || forbidden.some(name => env[name] !== undefined) ||
      Object.entries(expected).some(([name, value]) => env[name] !== undefined && env[name] !== value)) {
    throw new CliFailure("incompatible_environment");
  }
}

const isoDate = z.iso.datetime({ offset: true });
function instant(value) {
  if (!isoDate.safeParse(value).success) throw new CliFailure("invalid_arguments");
  return Date.parse(value);
}
const interaction = type => options => ({ type, interactionType: options.type, occurredAt: instant(options["occurred-at"]) });
// Required options, builder and optional flags.
const operations = {
  interact: [["type", "occurred-at"], interaction("record_interaction")],
  close: [["outcome"], options => ({ type: "close", outcome: options.outcome })],
  spam: [[], () => ({ type: "classify_spam" })],
  reopen: [["type", "occurred-at"], interaction("reopen")],
  "correct-spam": [["reason"], options => ({ type: "correct_spam", reasonCode: options.reason })],
  "hold-apply": [["reason", "case"], options => ({ type: "apply_hold", reasonCode: options.reason, holdReference: options.case })],
  "hold-review": [[], () => ({ type: "review_hold" })],
  "hold-lift": [[], () => ({ type: "lift_hold" })],
  "notification-release": [[], () => ({ type: "notification_release" })],
  "notification-requeue": [[], options => ({ type: "notification_requeue", acceptDuplicateRisk: options["accept-duplicate-risk"] === true }), ["accept-duplicate-risk"]],
  "notification-confirm": [[], () => ({ type: "notification_confirm" })],
  "notification-abandon": [[], () => ({ type: "notification_abandon" })],
};
const queries = { show: ["reference"], list: ["status"], pending: ["review"] };

export function parseCommand(argv) {
  const [command, ...args] = argv;
  if (command === undefined || ["help", "--help", "-h"].includes(command)) return { command: "help" };
  const operation = Object.hasOwn(operations, command) ? operations[command] : undefined;
  const required = operation ? ["reference", "expected-revision", ...operation[0]] : Object.hasOwn(queries, command) ? queries[command] : undefined;
  if (!required) throw new CliFailure("unknown_command");
  const allowed = operation ? [...required, "operation-id"] : required;
  const flags = operation?.[2] ?? [];
  let parsed;
  try {
    parsed = parseArgs({ args, strict: true, allowPositionals: false, tokens: true, options: Object.fromEntries([...allowed.map(name => [name, { type: "string" }]), ...flags.map(name => [name, { type: "boolean" }])]) });
  } catch { throw new CliFailure("invalid_arguments"); }
  const { values, tokens } = parsed;
  // A repeated option would silently keep only its last value.
  if (tokens.length !== Object.keys(values).length || required.some(name => !values[name])) throw new CliFailure("invalid_arguments");
  if (!operation) return { command, options: { ...values } };
  if (!/^(0|[1-9][0-9]{0,3})$/.test(values["expected-revision"])) throw new CliFailure("invalid_arguments");
  const operationId = values["operation-id"] ?? randomUUID();
  if (!z.uuidv4().safeParse(operationId).success) throw new CliFailure("invalid_arguments");
  return {
    command,
    request: { reference: values.reference, operationId, expectedRevision: Number(values["expected-revision"]), performedBy, operation: operation[1](values) },
  };
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const nativeRequire = createRequire(import.meta.url);
const modules = new Map();
// Shared with the Job as plain modules, which the CommonJS loader below cannot load.
const shared = new Map([["contact-notification-email.mjs", notificationEmail], ["contact-notification-event.mjs", notificationEvent]]
  .map(([name, exports]) => [path.resolve(root, "scripts", name), exports]));
/** Loads server TypeScript without the Next.js bundler, as the test suites do. */
export function loadServer(file) {
  const filename = path.resolve(root, file);
  if (modules.has(filename)) return modules.get(filename).exports;
  const ts = nativeRequire("typescript");
  const record = { exports: {} };
  modules.set(filename, record);
  const source = ts.transpileModule(fs.readFileSync(filename, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const require = name => {
    if (name === "server-only") return {};
    if (name.startsWith("@/")) return loadServer(`src/${name.slice(2)}.ts`);
    if (name.startsWith(".") && name.endsWith(".mjs")) {
      const exports = shared.get(path.resolve(path.dirname(filename), name));
      if (!exports) throw new Error("Unknown shared module");
      return exports;
    }
    if (name.startsWith(".")) return loadServer(`${path.resolve(path.dirname(filename), name)}.ts`);
    return nativeRequire(name);
  };
  vm.runInThisContext(`(function(module, exports, require) { ${source}\n})`)(record, record.exports, require);
  return record.exports;
}

async function connect() {
  // The SDK would retry a closed port for minutes.
  await new Promise((resolve, reject) => {
    const socket = net.connect(emulator);
    const fail = () => { socket.destroy(); reject(new CliFailure("emulator_unavailable")); };
    socket.setTimeout(2000, fail);
    socket.once("error", fail);
    socket.once("connect", () => { socket.destroy(); resolve(); });
  });
  const { Firestore } = nativeRequire("@google-cloud/firestore");
  // Insecure gRPC credentials never consult ADC. The REST transport would, so it is
  // disabled explicitly: that setting takes precedence over FIRESTORE_PREFER_REST.
  return new Firestore({ projectId, databaseId: "(default)", ...emulator, ssl: false, preferRest: false });
}

const dates = new Set(["createdAt", "updatedAt", "lastCommercialInteractionAt", "closedAt", "spamClassifiedAt", "expiresAt", "retentionGraceUntil", "appliedAt", "reviewAt", "performedAt"]);
const format = value => JSON.stringify(value, (key, item) => dates.has(key) && typeof item === "number" ? new Date(item).toISOString() : item, 2);

export async function run(argv, env, { out = console.log, err = console.error, open = connect } = {}) {
  let db, admin, domain;
  try {
    const { command, options, request } = parseCommand(argv);
    if (command === "help") { out(help); return 0; }
    assertLocalEnvironment(env);
    admin = loadServer("src/lib/contact/server/admin.ts");
    domain = loadServer("src/lib/contact/server/lifecycle.ts");
    db = await open();
    if (command === "show") out(format(await admin.getRequest(db, options.reference)));
    else if (command === "list" || command === "pending") {
      const result = await admin.listRequests(db, options);
      out(format({ ...result, requests: result.requests.map(({ reference, revision, graceExtensions, lifecycle }) => ({ reference, revision, graceExtensions, lifecycle })) }));
      if (result.inconsistent.length) err("Aviso: hay solicitudes inconsistentes que requieren revisión manual.");
      if (result.truncated) err("Aviso: la lista está incompleta.");
    } else {
      // Shown first: it is needed to retry safely if the response is lost.
      err(`operationId: ${request.operationId}`);
      const result = await admin.performOperation(db, request);
      out(format(result));
      if (result.duplicate) err("Aviso: la operación ya estaba aplicada; no se modificó nada.");
      else if (result.graceExtensions > 1 && ["close", "correct-spam", "hold-lift"].includes(command)) err(`Aviso: el margen de retención se ha concedido ${result.graceExtensions} veces. Verifique que esté justificado.`);
      else if (request.operation.acceptDuplicateRisk) err("Aviso: se aceptó el riesgo de duplicado; el destinatario podría recibir el correo más de una vez.");
    }
    return 0;
  } catch (error) {
    // Only codes: SDK errors and arguments may contain document contents.
    const known = error instanceof CliFailure || (admin && error instanceof admin.AdminFailure) || (domain && error instanceof domain.LifecycleError);
    err(`Error: ${known ? error.code : "operation_failed"}. Use "help" para ver la ayuda.`);
    return 1;
  } finally {
    await db?.terminate();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await run(process.argv.slice(2), process.env);
}
