import { createHash, randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";
import { Firestore, Timestamp } from "@google-cloud/firestore";
import { z } from "zod";
import { commercialEmail, parseCommercialRequest, recipient, sender } from "./contact-notification-email.mjs";

const environment = "dev";
const projectId = "estrada-engineering-dev";
const jobName = "estrada-contact-notifications-dev";
const eventIdSchema = z.string().length(47).regex(/^notify-dev-[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);
const minute = 60_000;
const windowMs = 60 * minute;
const sendTimeout = 10_000;
// Leave 15 seconds of the 60-second task timeout for sending and finalizing.
const batchClaimBudget = 45_000;
const maxAttempts = 4;
// The provider remembers an Idempotency-Key for 24 hours. This shorter window is
// the longest in which a repeated send may be assumed to be recognized. It reduces
// duplicates but does not exclude them: delivery is at least once. Not used yet.
export const conservativeDedupWindowMs = 20 * 60 * minute;
// A page per query lets the batch step over documents that fail validation.
const pageSize = 5;
const maxEventsPerRun = 3;
const commercialKind = "contact-request-v1";
const technicalKind = "contact-notification-technical-v1";
const collectionName = "contactRequests";
// Prepares a future TTL policy only; nothing here reads expiresAt or deletes.
const retentionMs = 30 * 24 * 60 * minute;
// "accepted" means accepted by the provider, not delivered to the recipient.
const terminalStates = ["accepted", "failed"];
const pendingStates = ["queued", "retry", "processing"];
// Fields that only a commercial request has. A technical event carrying any of them
// is contradictory: it is skipped, so it never receives a technical expiry.
const requestOnlyFields = ["schemaVersion", "businessStatus", "reference", "privacy", "idempotency"];
const timestamp = z.number().int().nonnegative();
const progress = {
  attempts: z.number().int().min(1).max(maxAttempts),
  firstAttemptAt: timestamp,
  payloadHash: z.string().length(64),
  ambiguous: z.boolean(),
};
const notificationSchema = z.discriminatedUnion("state", [
  z.object({ state: z.literal("queued"), attempts: z.literal(0) }),
  z.object({ state: z.literal("retry"), ...progress, retryAt: timestamp }),
  z.object({ state: z.literal("processing"), ...progress, leaseUntil: timestamp, token: z.uuid() }),
]);

// The job writes every field of a commercial notification: an unknown one means
// that something else owns the document, so it is left untouched.
const commercialFields = { eventId: z.string(), createdAt: timestamp };
const commercialNotificationSchema = z.discriminatedUnion("state", [
  z.strictObject({ state: z.literal("queued"), attempts: z.literal(0), ...commercialFields }),
  z.strictObject({ state: z.literal("retry"), ...progress, ...commercialFields, retryAt: timestamp }),
  z.strictObject({ state: z.literal("processing"), ...progress, ...commercialFields, leaseUntil: timestamp, token: z.uuid() }),
]);

export function jobConfig(env) {
  const event = eventIdSchema.safeParse(env.CONTACT_NOTIFICATION_EVENT_ID);
  const batch = env.CONTACT_NOTIFICATION_BATCH === "1";
  const validSelection = batch
    ? env.CONTACT_NOTIFICATION_EVENT_ID === undefined
    : (env.CONTACT_NOTIFICATION_BATCH === undefined || env.CONTACT_NOTIFICATION_BATCH === "0") && event.success;
  const commercial = env.CONTACT_COMMERCIAL_NOTIFICATION;
  const overrides = [
    "K_SERVICE", "VERCEL", "VERCEL_ENV", "FIRESTORE_EMULATOR_HOST",
    "GOOGLE_APPLICATION_CREDENTIALS", "google_application_credentials",
    "GOOGLE_IMPERSONATE_SERVICE_ACCOUNT", "CLOUDSDK_AUTH_IMPERSONATE_SERVICE_ACCOUNT",
    "GCE_METADATA_HOST", "GCE_METADATA_IP",
  ];
  if (env.APP_ENV !== "dev" || env.APP_BUILD_PROFILE !== "review" || env.NODE_ENV !== "production" ||
      env.CLOUD_RUN_JOB !== jobName || !env.CLOUD_RUN_EXECUTION || env.CLOUD_RUN_TASK_COUNT !== "1" ||
      env.CLOUD_RUN_TASK_INDEX !== "0" || env.CONTACT_FIRESTORE_PROJECT !== projectId ||
      env.CONTACT_NOTIFICATION_ENABLED !== "1" || overrides.some(name => env[name] !== undefined) ||
      !validSelection || ![undefined, "0", "1"].includes(commercial) ||
      !/^re_[A-Za-z0-9_-]+$/.test(env.CONTACT_RESEND_API_KEY ?? "") ||
      /\s/.test(env.CONTACT_RESEND_API_KEY)) {
    throw new Error("notification_configuration_unavailable");
  }
  return { batch, commercial: commercial === "1", eventId: event.data, apiKey: env.CONTACT_RESEND_API_KEY };
}

export function resendSender(apiKey, request = fetch) {
  return async ({ eventId, body, timeout, now }) => {
    const response = await request("https://api.resend.com/emails", {
      method: "POST",
      redirect: "error",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": eventId,
      },
      body,
      signal: AbortSignal.timeout(timeout),
    });
    if (response.ok) {
      const { id } = await response.json();
      return typeof id === "string" && /^[a-zA-Z0-9_-]{1,100}$/.test(id)
        ? { kind: "accepted", providerId: id }
        : { kind: "retry", ambiguous: true };
    }
    if (response.status === 409) {
      const { name } = await response.json();
      return name === "concurrent_idempotent_requests"
        ? { kind: "retry", ambiguous: true }
        : { kind: "review" };
    }
    const retryAfter = response.headers.get("retry-after");
    await response.body?.cancel();
    if (response.status === 429 || response.status >= 500 || response.status === 408) {
      const delay = /^\d+$/.test(retryAfter ?? "") ? Number(retryAfter) * 1000 : Date.parse(retryAfter ?? "") - now;
      return { kind: "retry", ambiguous: response.status !== 429, delay: delay > 0 ? delay : 0 };
    }
    return { kind: "failed" };
  };
}

// TTL deletes whole documents and both kinds share the collection and the field,
// so the kind alone decides who owns expiresAt: the job for technical events, the
// request lifecycle for commercial ones.
function technicalExpiry({ state, finishedAt }) {
  // Every other state, manual_review included, still needs attention: no expiry,
  // not even one left behind by a terminal event that was queued again by hand.
  // Until the job claims such an event the stale date remains, so a manual requeue
  // must clear expiresAt in the same write (see infra/bootstrap/dev/firestore-ttl.tf).
  return { expiresAt: terminalStates.includes(state) ? Timestamp.fromMillis(finishedAt + retentionMs) : null };
}

// inspect() returns { current, body } for an event that may be processed, or an
// enumerated { reason } to skip it without changes. Reasons never carry values.
const technical = {
  name: "technical",
  kind: technicalKind,
  validId: id => eventIdSchema.safeParse(id).success,
  eventId: id => id,
  authorized: data => data.kind === technicalKind && data.environment === environment,
  inspect(id, data, batch) {
    if (requestOnlyFields.some(name => data[name] !== undefined)) return { reason: "commercial_fields" };
    const { notification } = data;
    const parsed = notificationSchema.safeParse(notification);
    if (!parsed.success || (batch && parsed.data.state === "queued" && !timestamp.safeParse(notification.createdAt).success)) {
      return { reason: "invalid_notification" };
    }
    return {
      current: parsed.data,
      body: JSON.stringify({
        from: sender,
        to: [recipient],
        subject: "[DEV] Prueba técnica de notificaciones",
        text: `Prueba técnica del formulario de contacto. Referencia: ${id}`,
      }),
    };
  },
  isSpam: () => false,
  rootFields: technicalExpiry,
};

const commercialType = {
  name: "commercial",
  kind: commercialKind,
  validId: id => /^[a-f0-9]{64}$/.test(id),
  eventId: id => `${id}:contact.v1`,
  authorized: data => data.kind === commercialKind && data.schemaVersion === 2,
  inspect(id, data) {
    const parsed = commercialNotificationSchema.safeParse(data.notification);
    if (!parsed.success) return { reason: "invalid_notification" };
    const request = parseCommercialRequest(id, data);
    return request ? { current: parsed.data, body: commercialEmail(request, environment) } : { reason: "invalid_request" };
  },
  isSpam: data => data.businessStatus === "spam",
  // Everything outside the notification map belongs to the request lifecycle.
  rootFields: () => ({}),
};

function save(transaction, type, ref, data, notification) {
  const { createdAt } = data.notification;
  transaction.update(ref, {
    notification: { ...notification, ...(createdAt === undefined ? {} : { createdAt }) },
    ...type.rootFields(notification),
  });
}

// Returns { state, error? } or { state: "ineligible", reason }. Only those
// enumerated values, the document ID and the event type may be logged.
async function processEvent(type, { db, id, send, clock, canClaim }) {
  if (!type.validId(id)) return { state: "ineligible", reason: "invalid_id" };
  const ref = db.collection(collectionName).doc(id);
  const eventId = type.eventId(id);
  const token = randomUUID();
  const authorized = data => data !== undefined && type.authorized(data) && data.notification?.eventId === eventId;
  function finish(transaction, data, progress, state, now, extra = {}) {
    save(transaction, type, ref, data, { ...progress, eventId, state, finishedAt: now, ...extra });
    return state;
  }
  const claim = await db.runTransaction(async transaction => {
    const data = (await transaction.get(ref)).data();
    if (!authorized(data)) return { state: "ineligible", reason: "not_authorized" };
    if (!pendingStates.includes(data.notification.state)) return { state: "ineligible", reason: "not_pending" };
    const { reason, current, body } = type.inspect(id, data, canClaim !== undefined);
    if (reason) return { state: "ineligible", reason };
    if (canClaim && !canClaim()) return { state: "budget_exhausted" };
    const now = clock();
    if (current.state === "processing" && current.leaseUntil > now) return { state: "waiting" };
    const ambiguous = current.state === "processing" || current.ambiguous === true;
    // Same transaction as the claim, so a classification is either seen here or
    // follows the claim. In the latter case the send in progress is not cancelled
    // and finishes normally; a later attempt would find the classification here.
    if (type.isSpam(data)) {
      const previous = current.state === "queued" ? { attempts: 0 } : {
        attempts: current.attempts, firstAttemptAt: current.firstAttemptAt, payloadHash: current.payloadHash, ambiguous,
      };
      return { state: finish(transaction, data, previous, ambiguous ? "manual_review" : "suppressed", now, { reason: "spam" }), error: "spam" };
    }
    const payloadHash = createHash("sha256").update(body).digest("hex");
    const firstAttemptAt = current.firstAttemptAt ?? now;
    const saved = { attempts: current.attempts, firstAttemptAt, payloadHash: current.payloadHash ?? payloadHash, ambiguous };
    if (saved.payloadHash !== payloadHash || firstAttemptAt > now) {
      return { state: finish(transaction, data, saved, "manual_review", now), error: "inconsistent_attempt" };
    }
    const deadline = firstAttemptAt + windowMs;
    if (current.attempts >= maxAttempts || now >= deadline) {
      return { state: finish(transaction, data, saved, ambiguous ? "manual_review" : "failed", now), error: "attempts_exhausted" };
    }
    if (current.state === "retry" && current.retryAt > now) return { state: "waiting" };
    const progress = { ...saved, attempts: saved.attempts + 1 };
    const leaseUntil = Math.min(now + minute, deadline);
    save(transaction, type, ref, data, { ...progress, eventId, state: "processing", token, leaseUntil });
    return { progress, leaseUntil, deadline, body };
  });
  if (claim.state) return claim;

  const sendAt = clock();
  const timeout = Math.min(sendTimeout, claim.leaseUntil - sendAt);
  if (timeout <= 0) return { state: "waiting" };
  let result, error;
  try {
    result = await send({ eventId, body: claim.body, timeout, now: sendAt });
    if (result.kind === "review") error = "provider_conflict";
    else if (result.kind === "failed") error = "provider_rejected";
    else if (result.kind === "retry") error = result.ambiguous ? "provider_unavailable" : "provider_rate_limited";
  } catch {
    result = { kind: "retry", ambiguous: true };
    error = "send_interrupted";
  }

  const state = await db.runTransaction(async transaction => {
    const data = (await transaction.get(ref)).data();
    const now = clock();
    if (!authorized(data) || data.notification.state !== "processing" ||
        data.notification.token !== token || claim.leaseUntil <= now) return "waiting";
    if (result.kind === "accepted") {
      return finish(transaction, data, claim.progress, "accepted", now, result.providerId ? { providerId: result.providerId } : {});
    }
    const progress = { ...claim.progress, ambiguous: claim.progress.ambiguous || result.ambiguous === true };
    const retryAt = now + Math.max(2 ** (progress.attempts - 1) * minute, result.delay ?? 0);
    if (result.kind === "retry" && progress.attempts < maxAttempts && retryAt < claim.deadline) {
      save(transaction, type, ref, data, { ...progress, eventId, state: "retry", retryAt });
      return "retry";
    }
    return finish(transaction, data, progress, progress.ambiguous || result.kind === "review" ? "manual_review" : "failed", now);
  });
  return { state, ...(error ? { error } : {}) };
}

async function processAndLog(type, { log, ...options }) {
  const { state, reason, error } = await processEvent(type, options);
  log({ id: options.id, kind: type.name, state, ...(reason ? { reason } : {}), ...(error ? { error } : {}) });
  return state;
}

export function processContactNotification({ db, eventId, send, clock = Date.now, canClaim, log = () => {} }) {
  return processAndLog(technical, { db, id: eventId, send, clock, canClaim, log });
}

export async function processContactNotificationBatch({
  db, send, commercial = false, clock = Date.now, elapsedClock = () => performance.now(), log = () => {},
}) {
  const startedAt = elapsedClock();
  const canClaim = () => elapsedClock() - startedAt < batchClaimBudget;
  const now = clock();
  const events = db.collection(collectionName);
  const sources = [
    { type: technical, events: events.where("kind", "==", technicalKind).where("environment", "==", environment) },
    ...(commercial ? [{ type: commercialType, events: events.where("kind", "==", commercialKind) }] : []),
  ];
  // Recoveries come first. Within each state, kinds alternate.
  const queries = [
    ["processing", "notification.leaseUntil", true],
    ["retry", "notification.retryAt", true],
    ["queued", "notification.createdAt", false],
  ].flatMap(([state, field, due]) => sources.map(({ type, events }) => {
    const pending = events.where("notification.state", "==", state);
    return { type, query: (due ? pending.where(field, "<=", now) : pending).orderBy(field).limit(pageSize).select() };
  }));
  const pages = await Promise.all(queries.map(async ({ type, query }) => ({ type, docs: (await query.get()).docs })));
  const statuses = [];
  const seen = new Set();
  let processed = 0;
  for (const { type, docs } of pages) {
    // Each query contributes one event; only ineligible documents are passed over.
    for (const { id } of docs) {
      if (processed >= maxEventsPerRun) return statuses;
      if (seen.has(id)) continue;
      seen.add(id);
      if (!canClaim()) return [...statuses, "budget_exhausted"];
      const status = await processAndLog(type, { db, id, send, clock, canClaim, log });
      statuses.push(status);
      if (status === "budget_exhausted") return statuses;
      if (status !== "ineligible") {
        processed++;
        break;
      }
    }
  }
  return statuses;
}

async function main() {
  const { batch, commercial, eventId, apiKey } = jobConfig(process.env);
  const db = new Firestore({ projectId, databaseId: "(default)" });
  try {
    const send = resendSender(apiKey);
    const log = entry => console.info("contact_notification:", JSON.stringify(entry));
    if (batch) {
      const statuses = await processContactNotificationBatch({ db, send, commercial, log });
      console.info("contact_notification_batch:", JSON.stringify(statuses));
    } else {
      await processContactNotification({ db, eventId, send, log });
    }
  } finally {
    await db.terminate();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(() => {
    console.error("contact_notification: job_failed");
    process.exitCode = 1;
  });
}
