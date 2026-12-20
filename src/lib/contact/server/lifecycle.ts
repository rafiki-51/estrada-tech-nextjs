import "server-only";
import { z } from "zod";

// Pure commercial lifecycle domain: no SDK, environment or system clock. Instants
// are integer UTC milliseconds supplied by the caller. Existence, authorization,
// concurrency and deduplication of operations belong to the persistence layer.

const DAY = 86_400_000;
const GRACE = 30 * DAY;
const SHORT_RETENTION = 30 * DAY;
const HOLD_REVIEW = 90 * DAY;
const RETENTION_MONTHS = 6;
// Upper bound of a Firestore Timestamp, so that every instant can be persisted.
const MAX_INSTANT = Date.UTC(9999, 11, 31, 23, 59, 59, 999);

export type LifecycleErrorCode =
  | "invalid_date" | "invalid_input" | "unsupported_document" | "invalid_record"
  | "inconsistent_record" | "future_event" | "invalid_transition" | "interaction_regression"
  | "interaction_not_after_closure";
export class LifecycleError extends Error {
  constructor(public code: LifecycleErrorCode, detail?: string) {
    super(detail ? `${code}: ${detail}` : code);
  }
}

const instant = z.number().int().min(0).max(MAX_INSTANT);
const outcomeSchema = z.enum(["won", "lost", "rejected", "abandoned"]);
const interactionTypeSchema = z.enum(["communication", "meeting", "call", "proposal", "quote"]);
const interactionSchema = z.strictObject({ type: interactionTypeSchema, occurredAt: instant });
const spamCorrectionSchema = z.enum(["classification_error"]);
const holdReasonSchema = z.enum(["legal_obligation", "legal_dispute", "regulatory_request", "legal_review"]);
// Rejects emails and prose; it cannot prove that a reference is actually opaque.
const referenceSchema = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/);
const holdRequestSchema = z.strictObject({ reasonCode: holdReasonSchema, reference: referenceSchema });

const recordSchema = z.strictObject({
  kind: z.literal("contact-request-v1"),
  schemaVersion: z.literal(2),
  businessStatus: z.enum(["new", "active", "closed", "spam"]),
  closeOutcome: outcomeSchema.nullable(),
  createdAt: instant,
  updatedAt: instant,
  lastCommercialInteractionAt: instant,
  closedAt: instant.nullable(),
  spamClassifiedAt: instant.nullable(),
  expiresAt: instant.nullable(),
  retentionGraceUntil: instant.nullable(),
  retentionHold: z.strictObject({
    active: z.boolean(),
    reasonCode: holdReasonSchema.nullable(),
    reference: referenceSchema.nullable(),
    appliedAt: instant.nullable(),
    reviewAt: instant.nullable(),
  }),
});

export type ContactLifecycle = z.infer<typeof recordSchema>;
export type CloseOutcome = z.infer<typeof outcomeSchema>;
export type InteractionType = z.infer<typeof interactionTypeSchema>;
export type Interaction = z.infer<typeof interactionSchema>;
export type SpamCorrectionReason = z.infer<typeof spamCorrectionSchema>;
export type HoldReason = z.infer<typeof holdReasonSchema>;
export type HoldRequest = z.infer<typeof holdRequestSchema>;

function assertInstant(value: number): number {
  if (!instant.safeParse(value).success) throw new LifecycleError("invalid_date");
  return value;
}
// Arguments are validated whole before any property is read.
function parseInput<T>(schema: z.ZodType<T>, value: unknown, name: string): T {
  const parsed = schema.safeParse(value);
  if (parsed.success) return parsed.data;
  // A well-formed argument whose only defect is its instant keeps the date category.
  throw new LifecycleError(parsed.error.issues.every(issue => issue.path[0] === "occurredAt") ? "invalid_date" : "invalid_input", name);
}
const plus = (value: number, duration: number) => assertInstant(assertInstant(value) + duration);
const inactiveHold = (): ContactLifecycle["retentionHold"] => ({ active: false, reasonCode: null, reference: null, appliedAt: null, reviewAt: null });

// --- Calendar and retention -------------------------------------------------

/** Adds UTC calendar months, clamping to the last valid day of the target month. */
export function addCalendarMonths(value: number, months: number): number {
  const date = new Date(assertInstant(value));
  if (!Number.isInteger(months)) throw new LifecycleError("invalid_input", "months");
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months);
  const lastDay = new Date(date);
  lastDay.setUTCMonth(lastDay.getUTCMonth() + 1, 0);
  date.setUTCDate(Math.min(day, lastDay.getUTCDate()));
  return assertInstant(date.getTime());
}

// Internal: both require structurally valid input, guaranteed by parseLifecycle or
// by an operation on a parsed record. Callers read the validated expiresAt instead.

/** Expiration set by business policy alone; null while the request is active. */
function policyExpiration(record: ContactLifecycle): number | null {
  switch (record.businessStatus) {
    case "new": return addCalendarMonths(record.createdAt, RETENTION_MONTHS);
    case "active": return null;
    case "closed":
      if (record.closedAt === null || record.closeOutcome === null) throw new LifecycleError("inconsistent_record", "closed");
      return record.closeOutcome === "rejected"
        ? plus(record.closedAt, SHORT_RETENTION)
        : addCalendarMonths(record.lastCommercialInteractionAt, RETENTION_MONTHS);
    case "spam":
      if (record.spamClassifiedAt === null) throw new LifecycleError("inconsistent_record", "spam");
      return plus(record.spamClassifiedAt, SHORT_RETENTION);
  }
}

/** Policy combined with legal hold and the stored grace limit. Never reads a clock. */
function effectiveExpiration(record: ContactLifecycle): number | null {
  const policy = policyExpiration(record);
  if (policy === null || record.retentionHold.active) return null;
  return record.retentionGraceUntil === null ? policy : Math.max(policy, record.retentionGraceUntil);
}

// --- Invariants -------------------------------------------------------------

/**
 * Validates a record at the evaluation instant and returns an independent copy.
 * Technical, historical and unknown-version documents are never eligible.
 */
export function parseLifecycle(value: unknown, now: number): ContactLifecycle {
  assertInstant(now);
  const header = value as { kind?: unknown; schemaVersion?: unknown } | null | undefined;
  if (header?.kind !== "contact-request-v1" || header.schemaVersion !== 2) throw new LifecycleError("unsupported_document");
  const parsed = recordSchema.safeParse(value);
  if (!parsed.success) throw new LifecycleError("invalid_record", parsed.error.issues[0].path.join("."));
  const record = parsed.data;
  const { businessStatus: status, createdAt, updatedAt, lastCommercialInteractionAt: last, closedAt, spamClassifiedAt, retentionGraceUntil: grace, retentionHold: hold } = record;
  const check = (valid: boolean, detail: string) => { if (!valid) throw new LifecycleError("inconsistent_record", detail); };

  // Events belong to the past; expiresAt, retentionGraceUntil and reviewAt may not.
  for (const event of [createdAt, updatedAt, last, closedAt, spamClassifiedAt, hold.appliedAt]) {
    if (event !== null && event > now) throw new LifecycleError("future_event");
    check(event === null || (event >= createdAt && event <= updatedAt), "chronology");
  }
  check((status === "closed") === (closedAt !== null) && (status === "closed") === (record.closeOutcome !== null), "closed");
  check((status === "spam") === (spamClassifiedAt !== null), "spam");
  // Any interaction moves a request to active, so these states have none of their own.
  check((status !== "new" && status !== "spam") || last === createdAt, "lastCommercialInteractionAt");
  check(closedAt === null || closedAt >= last, "closedAt");
  // Every closure grants grace, and no operation can grant it beyond its own instant.
  check(closedAt === null || (grace !== null && grace >= closedAt + GRACE), "retentionGraceUntil");
  check(grace === null || (grace >= createdAt + GRACE && grace <= updatedAt + GRACE), "retentionGraceUntil");
  if (hold.active) {
    check(hold.reasonCode !== null && hold.reference !== null && hold.appliedAt !== null && hold.reviewAt !== null &&
      hold.reviewAt >= hold.appliedAt + HOLD_REVIEW && hold.reviewAt <= updatedAt + HOLD_REVIEW, "retentionHold");
  } else {
    check(hold.reasonCode === null && hold.reference === null && hold.appliedAt === null && hold.reviewAt === null, "retentionHold");
  }
  check(record.expiresAt === effectiveExpiration(record), "expiresAt");
  return record;
}

// --- Operations: each returns a new validated record --------------------------

function finish(record: ContactLifecycle, changes: Partial<ContactLifecycle>, now: number): ContactLifecycle {
  const next = { ...record, ...changes, updatedAt: now };
  return parseLifecycle({ ...next, expiresAt: effectiveExpiration(next) }, now);
}
function requireStatus(record: ContactLifecycle, ...allowed: ContactLifecycle["businessStatus"][]) {
  if (!allowed.includes(record.businessStatus)) throw new LifecycleError("invalid_transition", record.businessStatus);
}
function extendedGrace(record: ContactLifecycle, now: number): number {
  return Math.max(record.retentionGraceUntil ?? 0, plus(now, GRACE));
}
function interactionAt(record: ContactLifecycle, interaction: Interaction, now: number): number {
  const { occurredAt } = parseInput(interactionSchema, interaction, "interaction");
  if (occurredAt > now) throw new LifecycleError("future_event");
  if (occurredAt < record.lastCommercialInteractionAt) throw new LifecycleError("interaction_regression");
  // Only a new interaction, strictly after the closure, can reopen a request.
  if (record.closedAt !== null && occurredAt <= record.closedAt) throw new LifecycleError("interaction_not_after_closure");
  return occurredAt;
}

export function createLifecycle(now: number): ContactLifecycle {
  return parseLifecycle({
    kind: "contact-request-v1", schemaVersion: 2, businessStatus: "new", closeOutcome: null,
    createdAt: now, updatedAt: now, lastCommercialInteractionAt: now, closedAt: null, spamClassifiedAt: null,
    expiresAt: addCalendarMonths(now, RETENTION_MONTHS), retentionGraceUntil: null, retentionHold: inactiveHold(),
  }, now);
}

/** new → active, or a later interaction of an active request. */
export function recordInteraction(value: ContactLifecycle, interaction: Interaction, now: number): ContactLifecycle {
  const record = parseLifecycle(value, now);
  requireStatus(record, "new", "active");
  return finish(record, { businessStatus: "active", lastCommercialInteractionAt: interactionAt(record, interaction, now) }, now);
}

export function closeRequest(value: ContactLifecycle, outcome: CloseOutcome, now: number): ContactLifecycle {
  const record = parseLifecycle(value, now);
  requireStatus(record, "new", "active");
  parseInput(outcomeSchema, outcome, "outcome");
  if (record.businessStatus === "new" && outcome !== "rejected" && outcome !== "abandoned") throw new LifecycleError("invalid_transition", `new to ${outcome}`);
  return finish(record, { businessStatus: "closed", closeOutcome: outcome, closedAt: now, retentionGraceUntil: extendedGrace(record, now) }, now);
}

export function classifySpam(value: ContactLifecycle, now: number): ContactLifecycle {
  const record = parseLifecycle(value, now);
  requireStatus(record, "new");
  return finish(record, { businessStatus: "spam", spamClassifiedAt: now }, now);
}

export function reopenRequest(value: ContactLifecycle, interaction: Interaction, now: number): ContactLifecycle {
  const record = parseLifecycle(value, now);
  requireStatus(record, "closed");
  return finish(record, {
    businessStatus: "active", closeOutcome: null, closedAt: null,
    lastCommercialInteractionAt: interactionAt(record, interaction, now),
  }, now);
}

/** The reason is validated here; recording it belongs to the future audit trail. */
export function correctSpam(value: ContactLifecycle, reason: SpamCorrectionReason, now: number): ContactLifecycle {
  const record = parseLifecycle(value, now);
  requireStatus(record, "spam");
  parseInput(spamCorrectionSchema, reason, "reason");
  return finish(record, { businessStatus: "new", spamClassifiedAt: null, retentionGraceUntil: extendedGrace(record, now) }, now);
}

export function applyHold(value: ContactLifecycle, hold: HoldRequest, now: number): ContactLifecycle {
  const record = parseLifecycle(value, now);
  if (record.retentionHold.active) throw new LifecycleError("invalid_transition", "hold already active");
  const { reasonCode, reference } = parseInput(holdRequestSchema, hold, "hold");
  return finish(record, {
    retentionHold: { active: true, reasonCode, reference, appliedAt: now, reviewAt: plus(now, HOLD_REVIEW) },
  }, now);
}

/** Confirms that a hold is still justified and schedules its next review. */
export function reviewHold(value: ContactLifecycle, now: number): ContactLifecycle {
  const record = parseLifecycle(value, now);
  if (!record.retentionHold.active) throw new LifecycleError("invalid_transition", "no active hold");
  return finish(record, { retentionHold: { ...record.retentionHold, reviewAt: plus(now, HOLD_REVIEW) } }, now);
}

export function liftHold(value: ContactLifecycle, now: number): ContactLifecycle {
  const record = parseLifecycle(value, now);
  if (!record.retentionHold.active) throw new LifecycleError("invalid_transition", "no active hold");
  return finish(record, { retentionHold: inactiveHold(), retentionGraceUntil: extendedGrace(record, now) }, now);
}

// --- Read-only review queries -------------------------------------------------

export function needsCommercialReview(value: ContactLifecycle, now: number): boolean {
  const record = parseLifecycle(value, now);
  return record.businessStatus === "active" && now >= addCalendarMonths(record.lastCommercialInteractionAt, RETENTION_MONTHS);
}

/** An overdue review only reports true: it never lifts the hold. */
export function needsHoldReview(value: ContactLifecycle, now: number): boolean {
  const { retentionHold } = parseLifecycle(value, now);
  return retentionHold.reviewAt !== null && now >= retentionHold.reviewAt;
}
