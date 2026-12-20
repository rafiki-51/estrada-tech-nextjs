import { z } from "zod";
import { commercialEmail, parseCommercialRequest } from "./contact-notification-email.mjs";

// Shape and eligibility of commercial notifications, shared by the job and by the
// local administration so that both always agree on what the job would process.
// Pure: no SDK, clock, environment or administrative operation belongs here,
// because this file is part of the Job image.

const environment = "dev";
const minute = 60_000;
export const maxAttempts = 4;
// The provider remembers an Idempotency-Key for 24 hours. This shorter window is
// the longest in which a repeated send may be assumed to be recognized. It reduces
// duplicates but does not exclude them: delivery is at least once.
export const conservativeDedupWindowMs = 20 * 60 * minute;

const pendingStates = ["queued", "retry", "processing"];
export const timestamp = z.number().int().nonnegative();
/** Progress of one retry cycle; the history below spans every cycle. */
export const progressFields = {
  attempts: z.number().int().min(1).max(maxAttempts),
  firstAttemptAt: timestamp,
  payloadHash: z.string().length(64),
  ambiguous: z.boolean(),
};
const commercialFields = {
  eventId: z.string(),
  createdAt: timestamp,
  // First send attempt of the event. Never moved by a later cycle.
  dedupAnchorAt: timestamp.optional(),
  // Sticky: some attempt, in any cycle, may have reached the provider unconfirmed.
  everAmbiguous: z.boolean().optional(),
  requeueCount: z.number().int().positive().optional(),
  // Set by every requeue, so an acceptance covers only the cycle that it created.
  duplicateRiskAccepted: z.boolean().optional(),
};

// The job and the administration write every field of a commercial notification: an
// unknown one means that something else owns the document, so it is left untouched.
const pendingSchema = z.discriminatedUnion("state", [
  z.strictObject({ state: z.literal("queued"), attempts: z.literal(0), payloadHash: progressFields.payloadHash.optional(), ...commercialFields }),
  z.strictObject({ state: z.literal("retry"), ...progressFields, ...commercialFields, retryAt: timestamp }),
  z.strictObject({ state: z.literal("processing"), ...progressFields, ...commercialFields, leaseUntil: timestamp, token: z.uuid() }),
]);
const finished = {
  ...commercialFields,
  attempts: z.number().int().min(0).max(maxAttempts),
  firstAttemptAt: timestamp.optional(),
  payloadHash: progressFields.payloadHash.optional(),
  ambiguous: z.boolean().optional(),
  finishedAt: timestamp,
  reason: z.enum(["spam", "dedup_window_expired"]).optional(),
};
/** States that the job never selects. "accepted" is final and needs no operation. */
export const settledSchema = z.discriminatedUnion("state", [
  z.strictObject({ state: z.literal("held"), attempts: z.literal(0), eventId: z.string(), createdAt: timestamp }),
  z.strictObject({ state: z.literal("manual_review"), ...finished }),
  z.strictObject({ state: z.literal("failed"), ...finished, resolution: z.literal("manual_abandon").optional() }),
  z.strictObject({ state: z.literal("suppressed"), ...finished }),
]);

/**
 * Delivery history; documents written before it was recorded fall back to their only cycle.
 * @param {{ dedupAnchorAt?: number, firstAttemptAt?: number, everAmbiguous?: boolean, ambiguous?: boolean }} notification
 */
export function attemptHistory({ dedupAnchorAt, firstAttemptAt, everAmbiguous, ambiguous }) {
  return { dedupAnchorAt: dedupAnchorAt ?? firstAttemptAt, everAmbiguous: everAmbiguous ?? ambiguous };
}

/**
 * Whether a new send could no longer be assumed to be recognized by the provider.
 * Within the window that assumption is reasonable, never a guarantee.
 * @param {Parameters<typeof attemptHistory>[0]} notification
 * @param {number} now
 */
export function exceedsDedupWindow(notification, now) {
  const { dedupAnchorAt, everAmbiguous } = attemptHistory(notification);
  return everAmbiguous === true && (dedupAnchorAt === undefined || now - dedupAnchorAt >= conservativeDedupWindowMs);
}

export const commercialType = {
  name: "commercial",
  kind: "contact-request-v1",
  validId: id => /^[a-f0-9]{64}$/.test(id),
  eventId: id => `${id}:contact.v1`,
  authorized: data => data.kind === "contact-request-v1" && data.schemaVersion === 2,
  inspect(id, data) {
    const parsed = pendingSchema.safeParse(data.notification);
    if (!parsed.success) return { reason: "invalid_notification" };
    const request = parseCommercialRequest(id, data);
    return request ? { current: parsed.data, body: commercialEmail(request, environment) } : { reason: "invalid_request" };
  },
  isSpam: data => data.businessStatus === "spam",
  // Everything outside the notification map belongs to the request lifecycle.
  rootFields: () => ({}),
};

export function authorizes(type, id, data) {
  return data !== undefined && type.authorized(data) && data.notification?.eventId === type.eventId(id);
}

/**
 * Returns { current, body } for an event that the job may process, or an enumerated
 * { reason } for which it skips the document unchanged. Reasons never carry values.
 */
export function inspectEvent(type, id, data, batch = true) {
  if (!type.validId(id)) return { reason: "invalid_id" };
  if (!authorizes(type, id, data)) return { reason: "not_authorized" };
  if (!pendingStates.includes(data.notification.state)) return { reason: "not_pending" };
  return type.inspect(id, data, batch);
}
