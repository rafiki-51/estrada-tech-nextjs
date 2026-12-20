import "server-only";
import { createHash, createHmac } from "node:crypto";
import { Firestore, Timestamp } from "@google-cloud/firestore";
import { PRIVACY_NOTICE } from "../schema";
import { createLifecycle } from "./lifecycle";
import { storedLifecycle } from "./lifecycle-record";
import { ContactFailure, emulatorEndpoint, type ContactConfig } from "./policy";
import type { ContactValues, ContactSource } from "@/types/contact";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const clients = new Map<string, Firestore>();

export function contactFirestore(config: ContactConfig): Firestore {
  const key = `${config.mode}:${config.projectId}:${config.emulatorHost ?? ""}`;
  let client = clients.get(key);
  if (!client) {
    if (config.mode === "emulator") {
      const endpoint = emulatorEndpoint(config.emulatorHost ?? "");
      // FIRESTORE_PREFER_REST would otherwise select a transport that looks up ADC.
      client = new Firestore({ projectId: config.projectId, databaseId: "(default)", host: endpoint.host, port: endpoint.port, ssl: false, preferRest: false });
    } else {
      // Use ADC from the Cloud Run runtime service account.
      client = new Firestore({ projectId: config.projectId, databaseId: "(default)" });
    }
    clients.set(key, client);
  }
  return client;
}

type Limit = { times?: number[]; count?: number; day?: number };
function activeTimes(data: Limit | undefined, now: number): number[] {
  return (data?.times ?? []).filter(t => t > now - 15 * MINUTE).sort((a, b) => a - b);
}
function wait(times: number[], now: number): number {
  return Math.max(1, Math.ceil((times[0] + 15 * MINUTE - now) / 1000));
}
// expiresAt only prepares physical cleanup (no TTL policy yet), one day after the
// window closes. Admission must never read it: times and day remain authoritative.
function windowExpiry(times: number[]): Timestamp {
  return Timestamp.fromMillis(Math.max(...times) + 15 * MINUTE + DAY);
}

// Independent admission commit: malformed payloads, conflicts and retries count
// as attempts and cannot be refunded by a later transaction rollback.
export async function recordContactAttempt(db: Firestore, origin: string, now = Date.now()) {
  const ref = db.collection("contactLimits").doc(`attempts-v1-${origin}`);
  await db.runTransaction(async tx => {
    const snapshot = await tx.get(ref);
    const times = activeTimes(snapshot.data(), now);
    if (times.length >= 30) throw new ContactFailure(429, "rate_limited", wait(times, now));
    const recorded = [...times, now];
    tx.set(ref, { kind: "attempts-15m", times: recorded, updatedAt: now, expiresAt: windowExpiry(recorded) });
  }, { maxAttempts: 5 });
}

export async function persistContact(db: Firestore, input: ContactValues, source: ContactSource | undefined, privacyVersion: string, key: string, origin: string, hmacKey: string, now = Date.now(), currentVersion: string = PRIVACY_NOTICE.version, queueNotification = false) {
  const requestId = createHash("sha256").update(`contact-idempotency-v1:${key}`).digest("hex");
  const payloadHash = createHmac("sha256", hmacKey).update(JSON.stringify({ version: 1, ...input, source: source ?? null, privacy: privacyVersion })).digest("hex");
  const request = db.collection("contactRequests").doc(requestId);
  const short = db.collection("contactLimits").doc(`new-15m-v1-${origin}`);
  const daily = db.collection("contactLimits").doc(`new-day-v1-${origin}`);
  const day = Math.floor(now / DAY); // UTC day; rolling 15-minute windows above.
  return db.runTransaction(async tx => {
    const previous = await tx.get(request);
    if (previous.exists) {
      const data = previous.data()!;
      if (data.idempotency.validUntil <= now) throw new ContactFailure(409, "idempotency_expired");
      if (data.idempotency.payloadHash !== payloadHash) throw new ContactFailure(409, "idempotency_conflict");
      return { reference: requestId, duplicate: true };
    }
    // After the lookup: a retry of a stored request must survive a version change.
    if (privacyVersion !== currentVersion) throw new ContactFailure(409, "privacy_version_outdated");
    const [shortSnapshot, dailySnapshot] = await tx.getAll(short, daily);
    const times = activeTimes(shortSnapshot.data(), now);
    const priorDaily = dailySnapshot.data() as Limit | undefined;
    const count = priorDaily?.day === day ? priorDaily.count ?? 0 : 0;
    if (times.length >= 5) throw new ContactFailure(429, "rate_limited", wait(times, now));
    if (count >= 20) throw new ContactFailure(429, "rate_limited", Math.max(1, Math.ceil(((day + 1) * DAY - now) / 1000)));
    tx.create(request, {
      reference: requestId, ...input, source: source ?? null,
      ...storedLifecycle(createLifecycle(now)),
      privacy: { acceptedAt: now, noticeVersion: privacyVersion, mode: "test" },
      idempotency: { version: 1, payloadHash, validUntil: now + 7 * DAY },
      // Decided once, at creation: a retry returns above and never changes it.
      notification: { state: queueNotification ? "queued" : "held", eventId: `${requestId}:contact.v1`, attempts: 0, createdAt: now },
    });
    const recorded = [...times, now];
    tx.set(short, { kind: "new-15m", times: recorded, updatedAt: now, expiresAt: windowExpiry(recorded) });
    tx.set(daily, { kind: "new-day-utc", day, count: count + 1, updatedAt: now, expiresAt: Timestamp.fromMillis((day + 2) * DAY) });
    return { reference: requestId, duplicate: false };
  }, { maxAttempts: 5 });
}
