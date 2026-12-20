import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { createRequire } from "node:module";
import ts from "typescript";

const nativeRequire = createRequire(import.meta.url);
const record = { exports: {} };
const code = ts.transpileModule(fs.readFileSync("src/lib/contact/server/lifecycle.ts", "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
vm.runInThisContext(`(function(module,exports,require){${code}\n})`)(record, record.exports, name => name === "server-only" ? {} : nativeRequire(name));
const life = record.exports;

const DAY = 86_400_000;
const at = text => Date.parse(text);
const T0 = at("2026-01-10T12:34:56.789Z");
const SIX = at("2026-07-10T12:34:56.789Z");
const day = n => T0 + n * DAY;
const fails = (run, expected) => assert.throws(run, error => error instanceof life.LifecycleError && error.code === expected);
function freeze(value) {
  for (const child of Object.values(value)) if (child && typeof child === "object") freeze(child);
  return Object.freeze(value);
}
// Every fixture is deeply frozen: any mutation of an input would throw.
const call = (name, ...args) => freeze(life[name](...args));
const interact = (r, time, now = time) => call("recordInteraction", r, { type: "call", occurredAt: time }, now);
const reopen = (r, time, now = time) => call("reopenRequest", r, { type: "meeting", occurredAt: time }, now);
const close = (r, outcome, now) => call("closeRequest", r, outcome, now);
const hold = (r, now) => call("applyHold", r, { reasonCode: "legal_dispute", reference: "CASE-001" }, now);
const fresh = call("createLifecycle", T0);
const active = interact(fresh, day(1));
const closed = close(active, "won", day(2));
const spam = call("classifySpam", fresh, day(2));
const states = { new: fresh, active, closed, spam };
const none = { active: false, reasonCode: null, reference: null, appliedAt: null, reviewAt: null };

test("calendar months clamp to the last valid UTC day and keep the time of day", () => {
  for (const [from, to] of [
    ["2026-03-31T10:00:00.000Z", "2026-09-30T10:00:00.000Z"],
    ["2027-08-31T23:59:59.999Z", "2028-02-29T23:59:59.999Z"],
    ["2026-08-31T00:00:00.001Z", "2027-02-28T00:00:00.001Z"],
    ["2026-08-29T00:00:00.000Z", "2027-02-28T00:00:00.000Z"],
    ["2026-11-15T01:02:03.004Z", "2027-05-15T01:02:03.004Z"],
    ["2028-02-29T05:06:07.008Z", "2028-08-29T05:06:07.008Z"],
    ["2026-12-31T23:59:59.999Z", "2027-06-30T23:59:59.999Z"],
  ]) assert.equal(new Date(life.addCalendarMonths(at(from), 6)).toISOString(), to);
});

test("invalid, fractional and unrepresentable instants are rejected", () => {
  for (const value of [NaN, Infinity, -Infinity, 1.5, -1, 8.64e15, "0", null, undefined, new Date(0)]) {
    fails(() => life.addCalendarMonths(value, 6), "invalid_date");
    fails(() => life.createLifecycle(value), "invalid_date");
    fails(() => life.parseLifecycle(fresh, value), "invalid_date");
  }
  const end = at("9999-12-31T23:59:59.999Z");
  fails(() => life.addCalendarMonths(end, 6), "invalid_date");
  fails(() => life.createLifecycle(end), "invalid_date");
  fails(() => life.closeRequest(active, "won", end), "invalid_date");
  fails(() => life.addCalendarMonths(T0, 0.5), "invalid_input");
});

test("creation sets every field of the approved model", () => {
  assert.deepEqual(fresh, {
    kind: "contact-request-v1", schemaVersion: 2, businessStatus: "new", closeOutcome: null,
    createdAt: T0, updatedAt: T0, lastCommercialInteractionAt: T0, closedAt: null, spamClassifiedAt: null,
    expiresAt: SIX, retentionGraceUntil: null, retentionHold: none,
  });
});

test("each state and outcome follows its own retention policy", () => {
  assert.equal(active.expiresAt, null);
  assert.equal(spam.expiresAt, day(2) + 30 * DAY);
  assert.equal(spam.retentionGraceUntil, null);
  for (const outcome of ["won", "lost", "abandoned"]) {
    const result = close(active, outcome, day(2));
    assert.equal(result.expiresAt, at("2026-07-11T12:34:56.789Z"));
    assert.equal(result.closeOutcome, outcome);
  }
  const rejected = close(active, "rejected", day(100));
  assert.equal(rejected.expiresAt, day(130));
});

test("closing applies 30 days of grace only when ordinary expiration is sooner", () => {
  const now = at("2026-12-01T00:00:00.000Z");
  const overdue = close(active, "lost", now);
  assert.equal(overdue.expiresAt, now + 30 * DAY);
  assert.equal(overdue.lastCommercialInteractionAt, day(1));
  assert.equal(closed.retentionGraceUntil, day(32));
  assert.ok(closed.expiresAt > closed.retentionGraceUntil);
});

test("the greatest grace survives transitions and recalculation never extends it", () => {
  const reopened = reopen(closed, day(3));
  assert.equal(reopened.retentionGraceUntil, day(32));
  assert.equal(close(reopened, "won", day(3)).retentionGraceUntil, day(33));
  const corrected = call("correctSpam", spam, "classification_error", day(10));
  const again = call("classifySpam", corrected, day(11));
  assert.equal(again.retentionGraceUntil, day(40));
  assert.equal(again.expiresAt, day(41));
  for (const later of [day(50), day(4000)]) assert.deepEqual(life.parseLifecycle(closed, later), closed);
  // A grace beyond the policy wins by a millisecond; an earlier one does not shorten it.
  for (const [offset, expected] of [[1, SIX + 1], [0, SIX], [-1, SIX]]) {
    const result = call("correctSpam", spam, "classification_error", SIX - 30 * DAY + offset);
    assert.equal(result.retentionGraceUntil, SIX + offset);
    assert.equal(result.expiresAt, expected);
  }
});

test("a legal hold suspends expiration in every state and lifting restores the policy", () => {
  for (const [status, value] of Object.entries(states)) {
    const held = hold(value, day(5));
    assert.equal(held.businessStatus, status);
    assert.equal(held.expiresAt, null);
    assert.deepEqual(held.retentionHold, { active: true, reasonCode: "legal_dispute", reference: "CASE-001", appliedAt: day(5), reviewAt: day(95) });
    const lifted = call("liftHold", held, day(6));
    assert.deepEqual(lifted.retentionHold, none);
    assert.equal(lifted.retentionGraceUntil, day(36));
    const expected = { new: SIX, active: null, closed: closed.expiresAt, spam: day(36) };
    assert.equal(lifted.expiresAt, expected[status]);
    const late = call("liftHold", held, day(1000));
    assert.equal(late.expiresAt, status === "active" ? null : day(1030));
  }
});

test("hold operations require a compatible state, a controlled reason and a safe reference", () => {
  const held = hold(fresh, day(5));
  fails(() => hold(held, day(6)), "invalid_transition");
  fails(() => life.reviewHold(fresh, day(6)), "invalid_transition");
  fails(() => life.liftHold(fresh, day(6)), "invalid_transition");
  fails(() => life.liftHold(life.liftHold(held, day(6)), day(7)), "invalid_transition");
  for (const reasonCode of ["legal_obligation", "legal_dispute", "regulatory_request", "legal_review"]) {
    assert.equal(life.applyHold(fresh, { reasonCode, reference: "a" }, day(5)).retentionHold.reasonCode, reasonCode);
  }
  for (const reasonCode of ["other", "", null, undefined]) fails(() => life.applyHold(fresh, { reasonCode, reference: "a" }, day(5)), "invalid_input");
  for (const reference of ["", null, undefined, "persona@example.com", "texto libre", "a\n", "a".repeat(65)]) {
    fails(() => life.applyHold(fresh, { reasonCode: "legal_review", reference }, day(5)), "invalid_input");
  }
});

test("interactions activate a request and may be recorded late but never regress", () => {
  assert.equal(active.businessStatus, "active");
  const later = interact(active, day(4), day(6));
  assert.equal(later.lastCommercialInteractionAt, day(4));
  assert.equal(later.updatedAt, day(6));
  fails(() => interact(later, day(3), day(7)), "interaction_regression");
  fails(() => interact(fresh, T0 - 1, day(1)), "interaction_regression");
  fails(() => interact(active, day(8), day(7)), "future_event");
  fails(() => interact(active, NaN, day(7)), "invalid_date");
  for (const type of ["communication", "meeting", "call", "proposal", "quote"]) {
    assert.equal(life.recordInteraction(fresh, { type, occurredAt: day(1) }, day(1)).businessStatus, "active");
  }
  for (const type of ["retry", "read", undefined]) fails(() => life.recordInteraction(fresh, { type, occurredAt: day(1) }, day(1)), "invalid_input");
});

test("closing restricts outcomes from new and never counts as an interaction", () => {
  for (const outcome of ["rejected", "abandoned"]) {
    const result = close(fresh, outcome, day(3));
    assert.equal(result.closedAt, day(3));
    assert.equal(result.lastCommercialInteractionAt, T0);
  }
  for (const outcome of ["won", "lost"]) fails(() => close(fresh, outcome, day(3)), "invalid_transition");
  for (const outcome of ["other", null, undefined]) fails(() => close(active, outcome, day(3)), "invalid_input");
});

test("reopening clears the closure and requires a legitimate interaction", () => {
  const result = reopen(closed, day(9), day(10));
  assert.deepEqual(result, { ...closed, businessStatus: "active", closeOutcome: null, closedAt: null, expiresAt: null, lastCommercialInteractionAt: day(9), updatedAt: day(10) });
  fails(() => reopen(closed, T0, day(10)), "interaction_regression");
  fails(() => reopen(closed, day(11), day(10)), "future_event");
  fails(() => life.reopenRequest(closed, { type: "admin", occurredAt: day(9) }, day(10)), "invalid_input");
});

test("only an interaction strictly after the closure reopens a request", () => {
  const closedLate = close(active, "lost", day(10));
  for (const occurredAt of [day(1), day(5), day(10) - 1, day(10)]) {
    fails(() => reopen(closedLate, occurredAt, day(12)), "interaction_not_after_closure");
  }
  fails(() => reopen(closedLate, day(1) - 1, day(12)), "interaction_regression");
  fails(() => reopen(closedLate, day(12) + 1, day(12)), "future_event");
  const result = reopen(closedLate, day(10) + 1, day(12));
  assert.equal(result.businessStatus, "active");
  assert.equal(result.lastCommercialInteractionAt, day(10) + 1);
  const held = hold(closedLate, day(11));
  fails(() => reopen(held, day(10), day(12)), "interaction_not_after_closure");
  const reopened = reopen(held, day(10) + 1, day(12));
  assert.deepEqual(reopened.retentionHold, held.retentionHold);
  assert.equal(reopened.expiresAt, null);
});

test("malformed operation arguments raise stable errors, never a TypeError", () => {
  const type = "call", occurredAt = day(5), reasonCode = "legal_review", reference = "CASE-001";
  const malformed = [null, undefined, "text", 1, true, [], {}];
  for (const run of [
    value => life.recordInteraction(fresh, value, day(9)),
    value => life.recordInteraction(active, value, day(9)),
    value => life.reopenRequest(closed, value, day(9)),
  ]) {
    for (const value of [...malformed, { occurredAt }, { type: "admin", occurredAt }, { type: null, occurredAt }, { type, occurredAt, note: "x" }, { type: "admin", occurredAt: NaN }]) {
      fails(() => run(value), "invalid_input");
    }
    for (const value of [{ type }, { type, occurredAt: null }, { type, occurredAt: String(occurredAt) }, { type, occurredAt: 1.5 }, { type, occurredAt: -1 }]) {
      fails(() => run(value), "invalid_date");
    }
    assert.equal(run({ type, occurredAt }).businessStatus, "active");
  }
  for (const value of [...malformed, { reasonCode }, { reference }, { reasonCode, reference, note: "x" }, { reasonCode, reference, reviewAt: day(9) }, { reasonCode: "other", reference }, { reasonCode, reference: 1 }]) {
    fails(() => life.applyHold(fresh, value, day(9)), "invalid_input");
  }
});

test("internal retention calculations are not part of the public API", () => {
  assert.deepEqual(Object.keys(life).sort(), [
    "LifecycleError", "addCalendarMonths", "applyHold", "classifySpam", "closeRequest", "correctSpam", "createLifecycle",
    "liftHold", "needsCommercialReview", "needsHoldReview", "parseLifecycle", "recordInteraction", "reopenRequest", "reviewHold",
  ]);
});

test("spam correction restores the original retention with grace and a controlled reason", () => {
  const soon = call("correctSpam", spam, "classification_error", day(4));
  assert.deepEqual(soon, { ...fresh, updatedAt: day(4), retentionGraceUntil: day(34) });
  const late = call("correctSpam", spam, "classification_error", day(400));
  assert.equal(late.createdAt, T0);
  assert.equal(late.lastCommercialInteractionAt, T0);
  assert.equal(late.expiresAt, day(430));
  for (const reason of ["free text", "", undefined]) fails(() => life.correctSpam(spam, reason, day(4)), "invalid_input");
});

test("every transition outside the approved table is rejected, including repetitions", () => {
  const operations = [
    [r => interact(r, day(9)), ["new", "active"]],
    [r => close(r, "rejected", day(9)), ["new", "active"]],
    [r => call("classifySpam", r, day(9)), ["new"]],
    [r => reopen(r, day(9)), ["closed"]],
    [r => call("correctSpam", r, "classification_error", day(9)), ["spam"]],
  ];
  for (const [run, allowed] of operations) for (const [status, value] of Object.entries(states)) {
    if (allowed.includes(status)) assert.equal(run(value).createdAt, T0);
    else fails(() => run(value), "invalid_transition");
  }
});

test("commercial transitions preserve an active legal hold without expiration", () => {
  const steps = [
    [fresh, r => interact(r, day(9))], [active, r => interact(r, day(9))],
    [fresh, r => close(r, "rejected", day(9))], [active, r => close(r, "won", day(9))],
    [fresh, r => call("classifySpam", r, day(9))], [closed, r => reopen(r, day(9))],
    [spam, r => call("correctSpam", r, "classification_error", day(9))],
  ];
  for (const [value, run] of steps) {
    const held = hold(value, day(5)), result = run(held);
    assert.deepEqual(result.retentionHold, held.retentionHold);
    assert.notEqual(result.retentionHold, held.retentionHold);
    assert.equal(result.expiresAt, null);
  }
});

test("technical, historical and unknown-version documents are ineligible", () => {
  for (const value of [
    null, undefined, "text", {}, { kind: "contact-notification-technical-v1", environment: "dev" },
    { schemaVersion: 1, businessStatus: "new", closeOutcome: null, createdAt: T0, updatedAt: T0 },
    { ...fresh, schemaVersion: 1 }, { ...fresh, schemaVersion: 3 }, { ...fresh, kind: undefined }, { ...fresh, kind: "contact" },
  ]) {
    fails(() => life.parseLifecycle(value, day(1)), "unsupported_document");
    fails(() => hold(value, day(1)), "unsupported_document");
  }
});

test("malformed records and foreign or personal fields are rejected", () => {
  const missing = { ...fresh };
  delete missing.expiresAt;
  for (const value of [
    missing, { ...fresh, email: "persona@example.com" }, { ...fresh, notification: {} }, { ...fresh, businessStatus: "open" },
    { ...fresh, createdAt: String(T0) }, { ...fresh, updatedAt: T0 + 0.5 }, { ...fresh, expiresAt: Infinity },
    { ...fresh, retentionHold: null }, { ...fresh, retentionHold: { ...none, note: "x" } },
  ]) fails(() => life.parseLifecycle(value, day(1)), "invalid_record");
});

test("inconsistent combinations raise explicit errors instead of an expiration", () => {
  const held = hold(fresh, day(5)), h = held.retentionHold;
  const cases = [
    [fresh, { closeOutcome: "won" }], [fresh, { closedAt: T0 }], [fresh, { spamClassifiedAt: T0 }],
    [fresh, { expiresAt: null }], [fresh, { expiresAt: SIX - 1 }], [fresh, { expiresAt: SIX + 1 }],
    [fresh, { lastCommercialInteractionAt: T0 + 1, updatedAt: T0 + 1 }],
    [fresh, { retentionGraceUntil: T0 + 30 * DAY + 1 }], [fresh, { retentionGraceUntil: T0 }],
    [active, { expiresAt: day(300) }], [active, { lastCommercialInteractionAt: T0 - 1 }], [active, { updatedAt: T0 }],
    [closed, { closedAt: null }], [closed, { closeOutcome: null }], [closed, { closedAt: T0 }],
    [closed, { retentionGraceUntil: null }], [closed, { expiresAt: null }], [closed, { spamClassifiedAt: day(2) }],
    [spam, { spamClassifiedAt: null }], [spam, { spamClassifiedAt: T0 - 1 }], [spam, { expiresAt: null }],
    [held, { expiresAt: SIX }], [held, { retentionHold: none }], [held, { retentionHold: { ...h, active: false } }],
    ...["reasonCode", "reference", "appliedAt", "reviewAt"].map(key => [held, { retentionHold: { ...h, [key]: null } }]),
    ...[day(95) - 1, day(95) + 1].map(reviewAt => [held, { retentionHold: { ...h, reviewAt } }]),
    [fresh, { retentionHold: { ...none, reference: "CASE-001" } }],
  ];
  for (const [value, changes] of cases) {
    fails(() => life.parseLifecycle({ ...value, ...changes }, day(500)), "inconsistent_record");
  }
});

test("recorded events cannot be later than the evaluation instant", () => {
  fails(() => life.parseLifecycle(fresh, T0 - 1), "future_event");
  fails(() => close(active, "won", day(1) - 1), "future_event");
  const held = hold(fresh, day(5));
  fails(() => life.needsHoldReview(held, day(5) - 1), "future_event");
  // Expiration, grace and review dates are legitimately in the future.
  assert.deepEqual(life.parseLifecycle(held, day(5)), held);
});

test("commercial review is due exactly at six calendar months and changes nothing", () => {
  const due = at("2026-07-11T12:34:56.789Z");
  assert.equal(life.needsCommercialReview(active, due - 1), false);
  assert.equal(life.needsCommercialReview(active, due), true);
  assert.equal(life.needsCommercialReview(hold(active, day(5)), due), true);
  for (const value of [fresh, closed, spam]) assert.equal(life.needsCommercialReview(value, day(1000)), false);
  assert.deepEqual(life.parseLifecycle(active, day(1000)), active);
});

test("legal review is due exactly at 90 days, never lifts the hold and can be renewed", () => {
  const held = hold(closed, day(5));
  assert.equal(life.needsHoldReview(held, day(95) - 1), false);
  assert.equal(life.needsHoldReview(held, day(95)), true);
  assert.equal(life.needsHoldReview(fresh, day(1000)), false);
  const overdue = life.parseLifecycle(held, day(1000));
  assert.equal(overdue.retentionHold.active, true);
  assert.equal(overdue.expiresAt, null);
  const reviewed = call("reviewHold", held, day(100));
  assert.deepEqual(reviewed, { ...held, updatedAt: day(100), retentionHold: { ...held.retentionHold, reviewAt: day(190) } });
  assert.equal(life.needsHoldReview(reviewed, day(190) - 1), false);
  assert.equal(life.needsHoldReview(reviewed, day(190)), true);
});
