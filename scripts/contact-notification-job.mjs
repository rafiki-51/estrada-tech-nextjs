import { createHash, randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";
import { Firestore, Timestamp } from "@google-cloud/firestore";
import { z } from "zod";

const projectId = "estrada-engineering-dev";
const jobName = "estrada-contact-notifications-dev";
const eventIdSchema = z.string().length(47).regex(/^notify-dev-[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);
const minute = 60_000;
const windowMs = 60 * minute;
const sendTimeout = 10_000;
// Leave 15 seconds of the 60-second task timeout for sending and finalizing.
const batchClaimBudget = 45_000;
const maxAttempts = 4;
const technicalKind = "contact-notification-technical-v1";
const collectionName = "contactRequests";
// Prepares a future TTL policy only; nothing here reads expiresAt or deletes.
const retentionMs = 30 * 24 * 60 * minute;
// "accepted" means accepted by the provider, not delivered to the recipient.
const terminalStates = ["accepted", "failed"];
const commercialFields = ["schemaVersion", "businessStatus", "reference", "privacy", "idempotency"];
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

export function jobConfig(env) {
  const event = eventIdSchema.safeParse(env.CONTACT_NOTIFICATION_EVENT_ID);
  const batch = env.CONTACT_NOTIFICATION_BATCH === "1";
  const validSelection = batch
    ? env.CONTACT_NOTIFICATION_EVENT_ID === undefined
    : (env.CONTACT_NOTIFICATION_BATCH === undefined || env.CONTACT_NOTIFICATION_BATCH === "0") && event.success;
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
      !validSelection || !/^re_[A-Za-z0-9_-]+$/.test(env.CONTACT_RESEND_API_KEY ?? "") ||
      /\s/.test(env.CONTACT_RESEND_API_KEY)) {
    throw new Error("notification_configuration_unavailable");
  }
  return { batch, eventId: event.data, apiKey: env.CONTACT_RESEND_API_KEY };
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

function authorizedEvent(data, eventId) {
  return data?.kind === technicalKind && data.environment === "dev" &&
    data.notification?.eventId === eventId;
}

// TTL deletes whole documents, and commercial requests share this collection and
// field. A document carrying any commercial data never receives a technical expiry.
function technicalExpiry(data, { state, finishedAt }) {
  if (commercialFields.some(name => data[name] !== undefined)) return {};
  // Every other state, manual_review included, still needs attention: no expiry,
  // not even one left behind by a terminal event that was queued again by hand.
  // Until the job claims such an event the stale date remains, so a manual requeue
  // must clear expiresAt in the same write (see infra/bootstrap/dev/firestore-ttl.tf).
  return { expiresAt: terminalStates.includes(state) ? Timestamp.fromMillis(finishedAt + retentionMs) : null };
}

function save(transaction, ref, data, notification) {
  transaction.update(ref, { notification, ...technicalExpiry(data, notification) });
}

function finish(transaction, ref, data, eventId, progress, state, now, providerId) {
  const notification = { ...progress, eventId, state, finishedAt: now };
  if (providerId) notification.providerId = providerId;
  save(transaction, ref, data, notification);
  return state;
}

export async function processContactNotification({ db, eventId, send, clock = Date.now, canClaim }) {
  if (!eventIdSchema.safeParse(eventId).success) return "ineligible";
  const ref = db.collection(collectionName).doc(eventId);
  const body = JSON.stringify({
    from: "notifications@notify.estradatechsolutions.com",
    to: ["rafael.estrada@estradatechsolutions.com"],
    subject: "[DEV] Prueba técnica de notificaciones",
    text: `Prueba técnica del formulario de contacto. Referencia: ${eventId}`,
  });
  const payloadHash = createHash("sha256").update(body).digest("hex");
  const token = randomUUID();
  const claim = await db.runTransaction(async transaction => {
    const data = (await transaction.get(ref)).data();
    if (!authorizedEvent(data, eventId)) return "ineligible";
    const parsed = notificationSchema.safeParse(data.notification);
    if (!parsed.success) return "ineligible";
    const current = parsed.data;
    if (canClaim) {
      if (!canClaim()) return "budget_exhausted";
      if (current.state === "queued" && !timestamp.safeParse(data.notification.createdAt).success) {
        return "ineligible";
      }
    }
    const now = clock();
    if (current.state === "processing" && current.leaseUntil > now) return "waiting";
    const ambiguous = current.state === "processing" || current.ambiguous === true;
    const firstAttemptAt = current.firstAttemptAt ?? now;
    const saved = { attempts: current.attempts, firstAttemptAt, payloadHash: current.payloadHash ?? payloadHash, ambiguous };
    if (saved.payloadHash !== payloadHash || firstAttemptAt > now) {
      return finish(transaction, ref, data, eventId, saved, "manual_review", now);
    }
    const deadline = firstAttemptAt + windowMs;
    if (current.attempts >= maxAttempts || now >= deadline) {
      return finish(transaction, ref, data, eventId, saved, ambiguous ? "manual_review" : "failed", now);
    }
    if (current.state === "retry" && current.retryAt > now) return "waiting";
    const progress = { ...saved, attempts: saved.attempts + 1 };
    const leaseUntil = Math.min(now + minute, deadline);
    save(transaction, ref, data, { ...progress, eventId, state: "processing", token, leaseUntil });
    return { progress, leaseUntil, deadline };
  });
  if (typeof claim === "string") return claim;

  const sendAt = clock();
  const timeout = Math.min(sendTimeout, claim.leaseUntil - sendAt);
  if (timeout <= 0) return "waiting";
  let result;
  try {
    result = await send({ eventId, body, timeout, now: sendAt });
  } catch {
    result = { kind: "retry", ambiguous: true };
  }

  return db.runTransaction(async transaction => {
    const data = (await transaction.get(ref)).data();
    const now = clock();
    if (!authorizedEvent(data, eventId) || data.notification.state !== "processing" ||
        data.notification.token !== token || claim.leaseUntil <= now) return "waiting";
    if (result.kind === "accepted") {
      return finish(transaction, ref, data, eventId, claim.progress, "accepted", now, result.providerId);
    }
    const progress = { ...claim.progress, ambiguous: claim.progress.ambiguous || result.ambiguous === true };
    const retryAt = now + Math.max(2 ** (progress.attempts - 1) * minute, result.delay ?? 0);
    if (result.kind === "retry" && progress.attempts < maxAttempts && retryAt < claim.deadline) {
      save(transaction, ref, data, { ...progress, eventId, state: "retry", retryAt });
      return "retry";
    }
    return finish(transaction, ref, data, eventId, progress, progress.ambiguous || result.kind === "review" ? "manual_review" : "failed", now);
  });
}

export async function processContactNotificationBatch({
  db, send, clock = Date.now, elapsedClock = () => performance.now(),
}) {
  const startedAt = elapsedClock();
  const canClaim = () => elapsedClock() - startedAt < batchClaimBudget;
  const now = clock();
  const technicalEvents = db.collection(collectionName)
    .where("kind", "==", technicalKind)
    .where("environment", "==", "dev");
  const queries = [
    technicalEvents.where("notification.state", "==", "processing")
      .where("notification.leaseUntil", "<=", now).orderBy("notification.leaseUntil"),
    technicalEvents.where("notification.state", "==", "retry")
      .where("notification.retryAt", "<=", now).orderBy("notification.retryAt"),
    technicalEvents.where("notification.state", "==", "queued").orderBy("notification.createdAt"),
  ];
  const snapshots = await Promise.all(queries.map(query => query.limit(1).select().get()));
  const eventIds = new Set(snapshots.flatMap(snapshot => snapshot.docs.map(doc => doc.id)));
  const statuses = [];
  for (const eventId of eventIds) {
    if (!canClaim()) {
      statuses.push("budget_exhausted");
      break;
    }
    const status = await processContactNotification({ db, eventId, send, clock, canClaim });
    statuses.push(status);
    if (status === "budget_exhausted") break;
  }
  return statuses;
}

async function main() {
  const { batch, eventId, apiKey } = jobConfig(process.env);
  const db = new Firestore({ projectId, databaseId: "(default)" });
  try {
    const send = resendSender(apiKey);
    if (batch) {
      const statuses = await processContactNotificationBatch({ db, send });
      console.info("contact_notification_batch:", JSON.stringify(statuses));
    } else {
      const status = await processContactNotification({ db, eventId, send });
      console.info(`contact_notification: ${status}`);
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
