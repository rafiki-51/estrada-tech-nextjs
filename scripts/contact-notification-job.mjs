import { createHash, randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";
import { Firestore, Timestamp } from "@google-cloud/firestore";
import { z } from "zod";
import { recipient, sender } from "./contact-notification-email.mjs";
import {
  attemptHistory, authorizes, commercialType, exceedsDedupWindow, inspectEvent, maxAttempts, progressFields as progress, timestamp,
} from "./contact-notification-event.mjs";

const environment = "dev";
const projectId = "estrada-engineering-dev";
const jobName = "estrada-contact-notifications-dev";
const eventIdSchema = z.string().length(47).regex(/^notify-dev-[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);
const minute = 60_000;
const windowMs = 60 * minute;
const sendTimeout = 10_000;
// Leave 15 seconds of the 60-second task timeout for sending and finalizing.
const batchClaimBudget = 45_000;
// A page per query lets the batch step over documents that fail validation.
const pageSize = 5;
const maxEventsPerRun = 3;
const technicalKind = "contact-notification-technical-v1";
const collectionName = "contactRequests";
// Prepares a future TTL policy only; nothing here reads expiresAt or deletes.
const retentionMs = 30 * 24 * 60 * minute;
// "accepted" means accepted by the provider, not delivered to the recipient.
const terminalStates = ["accepted", "failed"];
// Fields that only a commercial request has. A technical event carrying any of them
// is contradictory: it is skipped, so it never receives a technical expiry.
const requestOnlyFields = ["schemaVersion", "businessStatus", "reference", "privacy", "idempotency"];
const notificationSchema = z.discriminatedUnion("state", [
  z.object({ state: z.literal("queued"), attempts: z.literal(0) }),
  z.object({ state: z.literal("retry"), ...progress, retryAt: timestamp }),
  z.object({ state: z.literal("processing"), ...progress, leaseUntil: timestamp, token: z.uuid() }),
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

const defined = fields => Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined));

// Every rewrite keeps the creation date and, for commercial events, the delivery
// history of all cycles. `unconfirmed` adds an outcome that the cycle's own
// `ambiguous` does not reflect.
function save(transaction, type, ref, data, notification, unconfirmed = false) {
  const { createdAt, requeueCount, duplicateRiskAccepted } = data.notification;
  let history = {};
  if (type === commercialType) {
    const previous = attemptHistory(data.notification);
    const outcomes = [previous.everAmbiguous, notification.ambiguous, unconfirmed || undefined].filter(value => value !== undefined);
    history = {
      dedupAnchorAt: previous.dedupAnchorAt ?? notification.firstAttemptAt,
      everAmbiguous: outcomes.length ? outcomes.includes(true) : undefined,
      requeueCount,
      duplicateRiskAccepted,
    };
  }
  transaction.update(ref, { notification: { ...notification, ...defined({ createdAt, ...history }) }, ...type.rootFields(notification) });
}

// Returns { state, error? } or { state: "ineligible", reason }. Only those
// enumerated values, the document ID and the event type may be logged.
async function processEvent(type, { db, id, send, clock, canClaim }) {
  if (!type.validId(id)) return { state: "ineligible", reason: "invalid_id" };
  const ref = db.collection(collectionName).doc(id);
  const eventId = type.eventId(id);
  const token = randomUUID();
  function finish(transaction, data, progress, state, now, extra = {}, unconfirmed = false) {
    save(transaction, type, ref, data, { ...progress, eventId, state, finishedAt: now, ...extra }, unconfirmed);
    return state;
  }
  const claim = await db.runTransaction(async transaction => {
    const data = (await transaction.get(ref)).data();
    const { reason, current, body } = inspectEvent(type, id, data, canClaim !== undefined);
    if (reason) return { state: "ineligible", reason };
    if (canClaim && !canClaim()) return { state: "budget_exhausted" };
    const now = clock();
    if (current.state === "processing" && current.leaseUntil > now) return { state: "waiting" };
    const ambiguous = current.state === "processing" || current.ambiguous === true;
    const previous = defined({
      attempts: current.attempts, firstAttemptAt: current.firstAttemptAt, payloadHash: current.payloadHash,
      ambiguous: current.state === "queued" ? undefined : ambiguous,
    });
    // A requeued event may have an ambiguous attempt in an earlier cycle.
    const unconfirmed = ambiguous || current.everAmbiguous === true;
    // Same transaction as the claim, so a classification is either seen here or
    // follows the claim. In the latter case the send in progress is not cancelled
    // and finishes normally; a later attempt would find the classification here.
    if (type.isSpam(data)) {
      return { state: finish(transaction, data, previous, unconfirmed ? "manual_review" : "suppressed", now, { reason: "spam" }), error: "spam" };
    }
    // Checked before every send, whatever the state: time may have passed since the
    // requeue that authorized this cycle or since the previous attempt.
    if (type === commercialType && current.duplicateRiskAccepted !== true &&
        exceedsDedupWindow({ ...current, everAmbiguous: unconfirmed }, now)) {
      const reason = "dedup_window_expired";
      return { state: finish(transaction, data, previous, "manual_review", now, { reason }), error: reason };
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
    if (!authorizes(type, id, data) || data.notification.state !== "processing" ||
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
    // A conflict means that the provider already knows the key: the event may have been sent.
    const conflict = result.kind === "review";
    return finish(transaction, data, progress, progress.ambiguous || conflict ? "manual_review" : "failed", now, {}, conflict);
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
    ...(commercial ? [{ type: commercialType, events: events.where("kind", "==", commercialType.kind) }] : []),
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
