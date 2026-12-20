import "server-only";
import { createHash } from "node:crypto";
import { Timestamp, type Firestore } from "@google-cloud/firestore";
import { z } from "zod";
import {
  applyHold, classifySpam, closeRequest, correctSpam, LifecycleError, liftHold, needsCommercialReview, needsHoldReview,
  recordInteraction, reopenRequest, reviewHold,
  type CloseOutcome, type ContactLifecycle, type HoldReason, type InteractionType, type SpamCorrectionReason,
} from "./lifecycle";
import { LIFECYCLE_FIELDS, lifecycleChanges, readLifecycle } from "./lifecycle-record";
// Same rules as the job. This module is not part of the application image, so
// neither is the script that it shares with the job.
import { parseCommercialRequest } from "../../../../scripts/contact-notification-email.mjs";
import {
  attemptHistory, authorizes, commercialType, exceedsDedupWindow, inspectEvent, settledSchema,
} from "../../../../scripts/contact-notification-event.mjs";

// Administrative persistence. Never import this module from a route or from the
// public handler: it trusts its caller to have authorized the operator.
//
// The audit trail lives inside the request, so it commits atomically with the
// change and is deleted with the request. It is never truncated: its length is
// the revision, and a full trail blocks further operations.

const COLLECTION = "contactRequests";
const AUDIT_FIELD = "adminOperations";
export const MAX_OPERATIONS = 200;
export const LIST_LIMIT = 500;
const READ_FIELDS = [...LIFECYCLE_FIELDS, "reference", AUDIT_FIELD];
// Needed only to apply the job's own validation. Never returned, logged or audited.
const EMAIL_FIELDS = ["name", "email", "company", "service", "description"];

export type AdminFailureCode =
  | "invalid_request" | "not_found" | "reference_mismatch" | "audit_inconsistent" | "audit_limit_reached"
  | "revision_conflict" | "operation_conflict"
  | "notification_inconsistent" | "invalid_notification_state" | "invalid_request_fields" | "request_still_spam" | "duplicate_risk_not_accepted";
export class AdminFailure extends Error {
  constructor(public code: AdminFailureCode) { super(code); }
}

const referenceSchema = z.string().regex(/^[a-f0-9]{64}$/);
const statusSchema = z.enum(["new", "active", "closed", "spam"]);
// Shape only: the domain engine owns which codes, dates and transitions are valid.
const code = z.string().max(64);
const operationSchema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("record_interaction"), interactionType: code, occurredAt: z.number() }),
  z.strictObject({ type: z.literal("close"), outcome: code }),
  z.strictObject({ type: z.literal("classify_spam") }),
  z.strictObject({ type: z.literal("reopen"), interactionType: code, occurredAt: z.number() }),
  z.strictObject({ type: z.literal("correct_spam"), reasonCode: code }),
  z.strictObject({ type: z.literal("apply_hold"), reasonCode: code, holdReference: code }),
  z.strictObject({ type: z.literal("review_hold") }),
  z.strictObject({ type: z.literal("lift_hold") }),
  z.strictObject({ type: z.literal("notification_release") }),
  z.strictObject({ type: z.literal("notification_requeue"), acceptDuplicateRisk: z.boolean() }),
  z.strictObject({ type: z.literal("notification_confirm") }),
  z.strictObject({ type: z.literal("notification_abandon") }),
]);
export type AdminOperation = z.infer<typeof operationSchema>;
type NotificationOperation = Extract<AdminOperation, { type: `notification_${string}` }>;
type LifecycleOperation = Exclude<AdminOperation, NotificationOperation>;
const isNotificationOperation = (operation: AdminOperation): operation is NotificationOperation => operation.type.startsWith("notification_");

const requestSchema = z.strictObject({
  reference: referenceSchema,
  operationId: z.uuidv4().toLowerCase(),
  expectedRevision: z.number().int().min(0).max(MAX_OPERATIONS),
  performedBy: z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/),
  operation: operationSchema,
});
export type AdminRequest = z.input<typeof requestSchema>;

const auditSchema = z.array(z.strictObject({
  operationId: z.uuidv4(),
  // Distinguishes a genuine retry from another operation reusing the identifier.
  requestHash: z.string().regex(/^[a-f0-9]{64}$/),
  operationType: z.enum(["record_interaction", "close", "classify_spam", "reopen", "correct_spam", "apply_hold", "review_hold", "lift_hold",
    "notification_release", "notification_requeue", "notification_confirm", "notification_abandon"]),
  performedAt: z.instanceof(Timestamp),
  performedBy: z.string(),
  previousStatus: statusSchema,
  newStatus: statusSchema,
  reasonCode: z.string().nullable(),
  // Only in notification operations, which leave the business status unchanged.
  notification: z.strictObject({ previousState: z.string(), newState: z.string(), acceptDuplicateRisk: z.boolean() }).optional(),
})).max(MAX_OPERATIONS);
type AuditEntry = z.infer<typeof auditSchema>[number];

const GRACE_OPERATIONS: readonly AuditEntry["operationType"][] = ["close", "correct_spam", "lift_hold"];

function view(reference: string, lifecycle: ContactLifecycle, audit: AuditEntry[]) {
  return {
    reference,
    revision: audit.length,
    lifecycle,
    // Repeated extensions are legitimate but must be visible to whoever reviews them.
    graceExtensions: audit.filter(entry => GRACE_OPERATIONS.includes(entry.operationType)).length,
    operations: audit.map(entry => ({
      operationId: entry.operationId, operationType: entry.operationType, performedAt: entry.performedAt.toMillis(),
      performedBy: entry.performedBy, previousStatus: entry.previousStatus, newStatus: entry.newStatus, reasonCode: entry.reasonCode,
      ...(entry.notification ? { notification: entry.notification } : {}),
    })),
  };
}
export type AdminView = ReturnType<typeof view>;

function readDocument(id: string, data: Record<string, unknown>, now: number) {
  const lifecycle = readLifecycle(data, now);
  if (data.reference !== id) throw new AdminFailure("reference_mismatch");
  const audit = auditSchema.safeParse(data[AUDIT_FIELD] ?? []);
  if (!audit.success) throw new AdminFailure("audit_inconsistent");
  return { lifecycle, audit: audit.data };
}

function parseReference(reference: string) {
  const parsed = referenceSchema.safeParse(reference);
  if (!parsed.success) throw new AdminFailure("invalid_request");
  return parsed.data;
}

function execute(record: ContactLifecycle, operation: LifecycleOperation, now: number): { next: ContactLifecycle; reasonCode: string | null } {
  // The engine validates every code at runtime; these casts only satisfy its types.
  switch (operation.type) {
    case "record_interaction":
    case "reopen": {
      const run = operation.type === "reopen" ? reopenRequest : recordInteraction;
      const interaction = { type: operation.interactionType as InteractionType, occurredAt: operation.occurredAt };
      return { next: run(record, interaction, now), reasonCode: interaction.type };
    }
    case "close": return { next: closeRequest(record, operation.outcome as CloseOutcome, now), reasonCode: operation.outcome };
    case "classify_spam": return { next: classifySpam(record, now), reasonCode: null };
    case "correct_spam": return { next: correctSpam(record, operation.reasonCode as SpamCorrectionReason, now), reasonCode: operation.reasonCode };
    case "apply_hold": return {
      next: applyHold(record, { reasonCode: operation.reasonCode as HoldReason, reference: operation.holdReference }, now),
      reasonCode: operation.reasonCode,
    };
    // The reason is kept because lifting the hold clears it from the request.
    case "review_hold": return { next: reviewHold(record, now), reasonCode: record.retentionHold.reasonCode };
    case "lift_hold": return { next: liftHold(record, now), reasonCode: record.retentionHold.reasonCode };
  }
}

const SOURCE_STATES: Record<NotificationOperation["type"], readonly string[]> = {
  notification_release: ["held"],
  notification_requeue: ["manual_review", "failed", "suppressed"],
  notification_confirm: ["manual_review"],
  notification_abandon: ["manual_review"],
};
const queues = (operation: AdminOperation) => operation.type === "notification_release" || operation.type === "notification_requeue";

/** Returns the whole notification map that replaces the current one. */
function executeNotification(reference: string, data: Record<string, unknown>, operation: NotificationOperation, now: number) {
  if (!authorizes(commercialType, reference, data)) throw new AdminFailure("notification_inconsistent");
  const { state } = data.notification as { state?: unknown };
  if (!SOURCE_STATES[operation.type].some(source => source === state)) throw new AdminFailure("invalid_notification_state");
  const parsed = settledSchema.safeParse(data.notification);
  if (!parsed.success) throw new AdminFailure("notification_inconsistent");
  const current = parsed.data, { eventId, createdAt } = current;
  // The job would skip these requests and they would occupy the head of its queue.
  if (queues(operation) && !parseCommercialRequest(reference, data)) throw new AdminFailure("invalid_request_fields");
  switch (operation.type) {
    case "notification_release": return { previousState: current.state, next: { eventId, state: "queued", attempts: 0, createdAt } };
    case "notification_requeue": {
      // Narrows the type; SOURCE_STATES already excludes it.
      if (current.state === "held") throw new AdminFailure("invalid_notification_state");
      if (current.state === "suppressed" && data.businessStatus === "spam") throw new AdminFailure("request_still_spam");
      if (exceedsDedupWindow(current, now) && !operation.acceptDuplicateRisk) throw new AdminFailure("duplicate_risk_not_accepted");
      const { dedupAnchorAt, everAmbiguous } = attemptHistory(current);
      return {
        previousState: current.state,
        // A new cycle: everything that is not history is dropped. The event ID and the
        // payload hash stay, so the job repeats the same key with the same payload.
        next: {
          eventId, state: "queued", attempts: 0, createdAt, everAmbiguous: everAmbiguous ?? false, requeueCount: (current.requeueCount ?? 0) + 1,
          // The job checks the window again before each send of this cycle.
          duplicateRiskAccepted: operation.acceptDuplicateRisk,
          ...(dedupAnchorAt === undefined ? {} : { dedupAnchorAt }),
          ...(current.payloadHash === undefined ? {} : { payloadHash: current.payloadHash }),
        },
      };
    }
    case "notification_confirm": return { previousState: current.state, next: { ...current, state: "accepted", finishedAt: now, resolution: "manual_confirm" } };
    case "notification_abandon": return { previousState: current.state, next: { ...current, state: "failed", finishedAt: now, resolution: "manual_abandon" } };
  }
}

/**
 * Applies one authorized operation. Retrying with the same operationId returns the
 * current state without writing; a stale expectedRevision is always rejected.
 */
export async function performOperation(db: Firestore, value: AdminRequest): Promise<AdminView & { duplicate: boolean }> {
  const parsed = requestSchema.safeParse(value);
  if (!parsed.success) throw new AdminFailure("invalid_request");
  const { reference, operationId, expectedRevision, performedBy, operation } = parsed.data;
  // Zod rebuilds objects in schema order, so equal operations hash equally.
  const requestHash = createHash("sha256").update(JSON.stringify({ version: 1, reference, operation })).digest("hex");
  const ref = db.collection(COLLECTION).doc(reference);
  return db.runTransaction(async tx => {
    // Personal data is read only by the operations that must validate it.
    const fieldMask = [...READ_FIELDS, ...(isNotificationOperation(operation) ? ["notification"] : []), ...(queues(operation) ? EMAIL_FIELDS : [])];
    const [snapshot] = await tx.getAll(ref, { fieldMask });
    if (!snapshot.exists) throw new AdminFailure("not_found");
    // Firestore's own read time, not the operator's clock, dates the operation.
    const now = snapshot.readTime.toMillis();
    const { lifecycle, audit } = readDocument(reference, snapshot.data()!, now);
    const previous = audit.find(entry => entry.operationId === operationId);
    if (previous) {
      if (previous.requestHash !== requestHash) throw new AdminFailure("operation_conflict");
      return { ...view(reference, lifecycle, audit), duplicate: true };
    }
    if (audit.length !== expectedRevision) throw new AdminFailure("revision_conflict");
    if (audit.length >= MAX_OPERATIONS) throw new AdminFailure("audit_limit_reached");
    if (isNotificationOperation(operation)) {
      const { previousState, next } = executeNotification(reference, snapshot.data()!, operation, now);
      const updated: AuditEntry[] = [...audit, {
        operationId, requestHash, operationType: operation.type, performedAt: Timestamp.fromMillis(now), performedBy,
        previousStatus: lifecycle.businessStatus, newStatus: lifecycle.businessStatus, reasonCode: null,
        notification: { previousState, newState: next.state, acceptDuplicateRisk: operation.type === "notification_requeue" && operation.acceptDuplicateRisk },
      }];
      // No lifecycle field is written, not even updatedAt: this is not an interaction
      // and the expiration is not recalculated.
      tx.update(ref, { notification: next, [AUDIT_FIELD]: updated });
      return { ...view(reference, lifecycle, updated), duplicate: false };
    }
    const { next, reasonCode } = execute(lifecycle, operation, now);
    const updated: AuditEntry[] = [...audit, {
      operationId, requestHash, operationType: operation.type, performedAt: Timestamp.fromMillis(now), performedBy,
      previousStatus: lifecycle.businessStatus, newStatus: next.businessStatus, reasonCode,
    }];
    // update() requires an existing document: a deleted request is never recreated.
    tx.update(ref, { ...lifecycleChanges(next), [AUDIT_FIELD]: updated });
    return { ...view(reference, next, updated), duplicate: false };
  }, { maxAttempts: 5 });
}

export async function getRequest(db: Firestore, value: string): Promise<AdminView> {
  const reference = parseReference(value);
  const [snapshot] = await db.getAll(db.collection(COLLECTION).doc(reference), { fieldMask: READ_FIELDS });
  if (!snapshot.exists) throw new AdminFailure("not_found");
  const { lifecycle, audit } = readDocument(reference, snapshot.data()!, snapshot.readTime.toMillis());
  return view(reference, lifecycle, audit);
}

export type AdminFilter =
  | { status: ContactLifecycle["businessStatus"] }
  | { review: "commercial" | "legal" | "notification" };
const filterSchema = z.union([z.strictObject({ status: statusSchema }), z.strictObject({ review: z.enum(["commercial", "legal", "notification"]) })]);

const PENDING_NOTIFICATION = ["held", "queued", "processing", "retry", "manual_review"];
// Read as well for the notification review, but with no pending delivery to warn about.
const REVIEWED_NOTIFICATION = [...PENDING_NOTIFICATION, "suppressed"];
const EXPIRY_NOTICE = 30 * 86_400_000;
const MINUTE = 60_000;
export const QUEUE_DELAY_NOTICE = 30 * MINUTE;
const isDue = {
  commercial: needsCommercialReview,
  legal: needsHoldReview,
  // Deleting a request also deletes its embedded notification: warn while there is
  // time to act. This only reports; it never postpones the commercial expiration.
  notification: (record: ContactLifecycle, now: number) => record.expiresAt !== null && record.expiresAt <= now + EXPIRY_NOTICE,
};

type QueueItem = { reference: string; ageMinutes: number };
function notificationReview() {
  return {
    held: [] as string[], queued: [] as QueueItem[], retry: [] as string[],
    manualReview: [] as { reference: string; anchorAgeMinutes: number | null; requiresAcceptDuplicateRisk: boolean; dedupWindowExpired: boolean }[],
    suppressed: [] as string[],
    skipped: [] as { reference: string; state: string; reason: string }[],
  };
}

/** Classifies one document with the job's validation. Only opaque IDs, states and codes leave this function. */
function classify(review: ReturnType<typeof notificationReview>, reference: string, data: Record<string, unknown>, now: number) {
  const { state } = data.notification as { state: string };
  const skip = (reason: string) => { review.skipped.push({ reference, state, reason }); };
  const age = (since: number) => Math.floor((now - since) / MINUTE);
  if (["queued", "retry", "processing"].includes(state)) {
    const { reason, current } = inspectEvent(commercialType, reference, data);
    if (reason || !current) skip(reason ?? "invalid_notification");
    else if (current.state === "retry") review.retry.push(reference);
    else if (current.state === "queued") {
      // createdAt survives a release or requeue, so the latest of those starts the wait.
      const audit = auditSchema.safeParse(data[AUDIT_FIELD] ?? []);
      const entry = audit.success ? audit.data.findLast(item => item.notification?.newState === "queued") : undefined;
      const since = entry?.performedAt.toMillis() ?? current.createdAt;
      if (now - since > QUEUE_DELAY_NOTICE) review.queued.push({ reference, ageMinutes: age(since) });
    }
    return;
  }
  // The job never selects these states: the reason is the one it would give once queued.
  if (!authorizes(commercialType, reference, data)) return skip("not_authorized");
  const parsed = settledSchema.safeParse(data.notification);
  if (!parsed.success) return skip("invalid_notification");
  const sendable = parseCommercialRequest(reference, data) !== null;
  if (!sendable) skip("invalid_request");
  if (parsed.data.state === "held") { if (sendable) review.held.push(reference); }
  else if (parsed.data.state === "suppressed") review.suppressed.push(reference);
  else if (parsed.data.state === "manual_review") {
    const { dedupAnchorAt } = attemptHistory(parsed.data);
    review.manualReview.push({
      reference, anchorAgeMinutes: dedupAnchorAt === undefined ? null : age(dedupAnchorAt),
      requiresAcceptDuplicateRisk: exceedsDedupWindow(parsed.data, now),
      // Why the job stopped it, as opposed to what a requeue would require now.
      dedupWindowExpired: parsed.data.reason === "dedup_window_expired",
    });
  }
}

/**
 * Lists requests by status or pending review. Equality filters only, so no composite
 * index is needed; due dates are decided after reading. Unreadable documents are
 * reported in `inconsistent`, and `truncated` warns that the list is incomplete.
 * The notification review keeps the expiry notice in `requests` and adds the
 * state of every delivery in `notifications`.
 */
export async function listRequests(db: Firestore, value: AdminFilter) {
  const parsed = filterSchema.safeParse(value);
  if (!parsed.success) throw new AdminFailure("invalid_request");
  const filter = parsed.data;
  const base = db.collection(COLLECTION).where("kind", "==", "contact-request-v1");
  const query = "status" in filter ? base.where("businessStatus", "==", filter.status)
    : filter.review === "commercial" ? base.where("businessStatus", "==", "active")
    : filter.review === "notification" ? base.where("notification.state", "in", REVIEWED_NOTIFICATION)
    : base.where("retentionHold.active", "==", true);
  const review = "review" in filter && filter.review === "notification" ? notificationReview() : undefined;
  const snapshot = await query.select(...READ_FIELDS, ...(review ? ["notification", ...EMAIL_FIELDS] : [])).limit(LIST_LIMIT + 1).get();
  const now = snapshot.readTime.toMillis();
  const requests: AdminView[] = [], inconsistent: string[] = [];
  for (const document of snapshot.docs.slice(0, LIST_LIMIT)) {
    const data = document.data();
    if (review) classify(review, document.id, data, now);
    try {
      const { lifecycle, audit } = readDocument(document.id, data, now);
      const selected = "status" in filter || (isDue[filter.review](lifecycle, now) && (!review || PENDING_NOTIFICATION.includes(data.notification.state)));
      if (selected) requests.push(view(document.id, lifecycle, audit));
    } catch (error) {
      if (!(error instanceof LifecycleError || error instanceof AdminFailure)) throw error;
      inconsistent.push(document.id);
    }
  }
  requests.sort((a, b) => a.lifecycle.createdAt - b.lifecycle.createdAt);
  return { requests, inconsistent, truncated: snapshot.docs.length > LIST_LIMIT, ...(review ? { notifications: review } : {}) };
}
