import "server-only";
import { Timestamp } from "@google-cloud/firestore";
import { parseLifecycle, type ContactLifecycle } from "./lifecycle";

// Firestore representation of the lifecycle domain. createdAt and updatedAt keep
// their original numeric form; every other instant is a native Timestamp.

/** The only document fields that lifecycle operations may read. */
export const LIFECYCLE_FIELDS = [
  "kind", "schemaVersion", "businessStatus", "closeOutcome", "createdAt", "updatedAt", "lastCommercialInteractionAt",
  "closedAt", "spamClassifiedAt", "expiresAt", "retentionGraceUntil", "retentionHold",
] as const satisfies readonly (keyof ContactLifecycle)[];

const encode = (value: number | null) => value === null ? null : Timestamp.fromMillis(value);
// Anything but null or a whole-millisecond Timestamp becomes NaN, which the domain
// rejects: a foreign representation must never be rounded or reinterpreted.
function decode(value: unknown) {
  if (value === null || value === undefined) return value;
  return value instanceof Timestamp && value.nanoseconds % 1_000_000 === 0 ? value.toMillis() : NaN;
}

/** Fields that an operation may change; identity and creation are excluded. */
export function lifecycleChanges(record: ContactLifecycle) {
  return {
    businessStatus: record.businessStatus,
    closeOutcome: record.closeOutcome,
    updatedAt: record.updatedAt,
    lastCommercialInteractionAt: encode(record.lastCommercialInteractionAt),
    closedAt: encode(record.closedAt),
    spamClassifiedAt: encode(record.spamClassifiedAt),
    expiresAt: encode(record.expiresAt),
    retentionGraceUntil: encode(record.retentionGraceUntil),
    retentionHold: {
      active: record.retentionHold.active,
      reasonCode: record.retentionHold.reasonCode,
      reference: record.retentionHold.reference,
      appliedAt: encode(record.retentionHold.appliedAt),
      reviewAt: encode(record.retentionHold.reviewAt),
    },
  };
}

export function storedLifecycle(record: ContactLifecycle) {
  return { kind: record.kind, schemaVersion: record.schemaVersion, createdAt: record.createdAt, ...lifecycleChanges(record) };
}

/** Projects and validates the domain part of a document; throws LifecycleError. */
export function readLifecycle(data: Record<string, unknown>, now: number): ContactLifecycle {
  const record: Record<string, unknown> = {};
  for (const field of LIFECYCLE_FIELDS) record[field] = data[field];
  for (const field of ["lastCommercialInteractionAt", "closedAt", "spamClassifiedAt", "expiresAt", "retentionGraceUntil"]) record[field] = decode(record[field]);
  const hold = record.retentionHold;
  if (hold && typeof hold === "object") {
    const { appliedAt, reviewAt } = hold as Record<string, unknown>;
    record.retentionHold = { ...hold, appliedAt: decode(appliedAt), reviewAt: decode(reviewAt) };
  }
  return parseLifecycle(record, now);
}
