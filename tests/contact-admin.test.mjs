import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { randomUUID } from "node:crypto";
import { Timestamp } from "@google-cloud/firestore";
import { allowedFiles } from "../scripts/container-context.mjs";
import { conservativeDedupWindowMs } from "../scripts/contact-notification-event.mjs";
import { assertLocalEnvironment, help, loadServer, parseCommand, run } from "../scripts/contact-admin.mjs";

const store = loadServer("src/lib/contact/server/store.ts");
const admin = loadServer("src/lib/contact/server/admin.ts");
const codec = loadServer("src/lib/contact/server/lifecycle-record.ts");
const { PRIVACY_NOTICE } = loadServer("src/lib/contact/schema.ts");
const DAY = 86_400_000;
const T0 = Date.parse("2026-08-31T10:00:00.123Z");
const valid = { name: "Persona ficticia", email: "persona@example.com", company: "Ejemplo", service: "software-engineering", description: "Necesitamos una prueba ficticia del formulario corporativo.", consent: true };
const failure = expected => error => error.code === expected;

// Minimal Firestore double. Request writes other than create (reception) and
// update (administration) are unsupported, so an unsafe write fails the test.
function fakeDb() {
  const documents = new Map(), masks = [], writes = [];
  let now = T0;
  const pick = (data, path) => path.split(".").reduce((value, key) => value?.[key], data);
  const snapshot = (path, mask) => {
    const data = documents.get(path);
    return {
      id: path.split("/")[1], exists: data !== undefined, readTime: Timestamp.fromMillis(now),
      data: () => data && Object.fromEntries(Object.entries(data).filter(([key]) => !mask || mask.includes(key))),
    };
  };
  async function getAll(...args) {
    const options = args.at(-1).fieldMask ? args.pop() : undefined;
    if (options) masks.push(options.fieldMask);
    return args.map(ref => snapshot(ref.path, options?.fieldMask));
  }
  function query(filters, mask, size) {
    return {
      where: (path, op, value) => { assert.ok(op === "==" || op === "in"); return query([...filters, [path, op === "in" ? value : [value]]], mask, size); },
      select: (...fields) => { masks.push(fields); return query(filters, fields, size); },
      limit: count => query(filters, mask, count),
      async get() {
        const paths = [...documents].filter(([path, data]) => path.startsWith("contactRequests/") && filters.every(([key, value]) => value.includes(pick(data, key)))).map(([path]) => path);
        return { readTime: Timestamp.fromMillis(now), docs: paths.slice(0, size).map(path => snapshot(path, mask)) };
      },
    };
  }
  return {
    documents, masks, writes, getAll,
    at(time) { now = time; return this; },
    collection: name => ({ doc: id => ({ path: `${name}/${id}` }), ...query([]) }),
    runTransaction: callback => callback({
      getAll,
      get: async ref => snapshot(ref.path),
      create(ref, data) { assert.ok(!documents.has(ref.path)); documents.set(ref.path, data); writes.push(ref.path); },
      set(ref, data) { assert.ok(ref.path.startsWith("contactLimits/")); documents.set(ref.path, data); },
      update(ref, data) { assert.ok(documents.has(ref.path)); documents.set(ref.path, { ...documents.get(ref.path), ...data }); writes.push(ref.path); },
    }),
    async terminate() {},
  };
}
async function received(db = fakeDb(), now = T0) {
  const key = randomUUID();
  const receive = time => store.persistContact(db, valid, "home", PRIVACY_NOTICE.version, key, randomUUID(), "key", time);
  const { reference } = await receive(now);
  const perform = (operation, expectedRevision, operationId = randomUUID()) =>
    admin.performOperation(db, { reference, operationId, expectedRevision, performedBy: "test-operator", operation });
  return { db, reference, receive, perform, data: () => db.documents.get(`contactRequests/${reference}`) };
}
const contact = time => ({ type: "record_interaction", interactionType: "call", occurredAt: time });

test("a new request stores the v2 lifecycle from one instant with native timestamps", async () => {
  const item = await received();
  const { notification, idempotency, privacy, reference, source, ...data } = item.data();
  assert.deepEqual(data, {
    ...valid, kind: "contact-request-v1", schemaVersion: 2, businessStatus: "new", closeOutcome: null, createdAt: T0, updatedAt: T0,
    lastCommercialInteractionAt: Timestamp.fromMillis(T0), closedAt: null, spamClassifiedAt: null,
    expiresAt: Timestamp.fromMillis(Date.parse("2027-02-28T10:00:00.123Z")), retentionGraceUntil: null,
    retentionHold: { active: false, reasonCode: null, reference: null, appliedAt: null, reviewAt: null },
  });
  assert.equal(reference, item.reference); assert.equal(source, "home");
  assert.equal(notification.state, "held"); assert.equal(notification.createdAt, T0);
  assert.equal(privacy.acceptedAt, T0); assert.equal(idempotency.version, 1);
  const before = structuredClone(Object.keys(item.data())), writes = item.db.writes.length, stored = item.data();
  assert.equal((await item.receive(T0 + DAY)).duplicate, true);
  assert.equal(item.data(), stored); assert.deepEqual(Object.keys(item.data()), before); assert.equal(item.db.writes.length, writes);
});

test("a request is queued only on demand and a retry never changes its notification", async () => {
  for (const [created, retried, state] of [[true, false, "queued"], [false, true, "held"], [undefined, true, "held"]]) {
    const db = fakeDb(), key = randomUUID();
    const save = (time, queue) => store.persistContact(db, valid, "home", PRIVACY_NOTICE.version, key, "origin", "key", time, undefined, queue);
    const { reference } = await save(T0, created), path = `contactRequests/${reference}`, stored = structuredClone(db.documents.get(path).notification);
    assert.deepEqual(stored, { state, eventId: `${reference}:contact.v1`, attempts: 0, createdAt: T0 });
    assert.equal((await save(T0 + DAY, retried)).duplicate, true);
    assert.deepEqual(db.documents.get(path).notification, stored); assert.equal(db.writes.length, 1);
  }
});

test("the stored representation round-trips and rejects foreign or rounded instants", async () => {
  const data = (await received()).data();
  assert.deepEqual(codec.storedLifecycle(codec.readLifecycle(data, T0)), Object.fromEntries(codec.LIFECYCLE_FIELDS.map(key => [key, data[key]])));
  const rejects = (changes, code) => assert.throws(() => codec.readLifecycle({ ...data, ...changes }, T0), failure(code));
  for (const expiresAt of [data.expiresAt.toMillis(), data.expiresAt.toDate(), "2027", undefined, new Timestamp(data.expiresAt.seconds, 123_000_001)]) rejects({ expiresAt }, "invalid_record");
  rejects({ createdAt: Timestamp.fromMillis(T0) }, "invalid_record");
  rejects({ retentionHold: undefined }, "invalid_record");
  rejects({ schemaVersion: 1 }, "unsupported_document");
  rejects({ kind: "contact-notification-technical-v1" }, "unsupported_document");
});

test("every operation commits state, expiration and audit together and preserves the rest", async () => {
  const item = await received(), original = item.data();
  const steps = [
    [{ type: "classify_spam" }, "spam", null],
    [{ type: "correct_spam", reasonCode: "classification_error" }, "new", "classification_error"],
    [contact(T0 + DAY), "active", "call"],
    [{ type: "apply_hold", reasonCode: "legal_review", holdReference: "CASE-1" }, "active", "legal_review"],
    [{ type: "review_hold" }, "active", "legal_review"],
    [{ type: "close", outcome: "won" }, "closed", "won"],
    [{ type: "lift_hold" }, "closed", "legal_review"],
    [{ type: "reopen", interactionType: "meeting", occurredAt: T0 + 8 * DAY }, "active", "meeting"],
  ];
  let status = "new";
  for (const [index, [operation, next, reasonCode]] of steps.entries()) {
    const now = T0 + (index + 2) * DAY;
    item.db.at(now);
    const result = await item.perform(operation, index);
    assert.equal(result.duplicate, false); assert.equal(result.revision, index + 1);
    const data = item.data(), entry = data.adminOperations.at(-1);
    assert.equal(data.businessStatus, next); assert.equal(data.updatedAt, now);
    assert.equal(data.expiresAt === null, next === "active" || data.retentionHold.active);
    assert.deepEqual([entry.operationType, entry.previousStatus, entry.newStatus, entry.reasonCode, entry.performedBy], [operation.type, status, next, reasonCode, "test-operator"]);
    assert.equal(entry.performedAt.toMillis(), now);
    status = next;
  }
  for (const field of [...Object.keys(valid), "reference", "source", "kind", "schemaVersion", "createdAt", "privacy", "idempotency", "notification"]) assert.deepEqual(item.data()[field], original[field], field);
  assert.equal((await admin.getRequest(item.db, item.reference)).graceExtensions, 3);
  assert.ok(!JSON.stringify(item.data().adminOperations).includes("CASE-1"));
  for (const mask of item.db.masks) for (const field of [...Object.keys(valid), "privacy", "idempotency", "notification"]) assert.ok(!mask.includes(field));
  // Reception retries still work and never touch administrative changes.
  const before = item.data();
  assert.equal((await item.receive(T0 + 2 * DAY)).duplicate, true);
  assert.equal(item.data(), before);
});

test("retries are deduplicated, reused identifiers conflict and stale revisions are rejected", async () => {
  const item = await received(), id = randomUUID();
  item.db.at(T0 + DAY);
  const close = { type: "close", outcome: "rejected" };
  await item.perform(close, 0, id);
  const stored = item.data();
  item.db.at(T0 + 20 * DAY);
  for (const [revision, operationId] of [[0, id], [1, id.toUpperCase()]]) {
    const retry = await item.perform(close, revision, operationId);
    assert.equal(retry.duplicate, true); assert.equal(retry.revision, 1);
  }
  await assert.rejects(item.perform({ ...close, outcome: "abandoned" }, 1, id), failure("operation_conflict"));
  await assert.rejects(item.perform(close, 0), failure("revision_conflict"));
  await assert.rejects(item.perform(close, 2), failure("revision_conflict"));
  await assert.rejects(item.perform(close, 1), failure("invalid_transition"));
  assert.equal(item.data(), stored);
});

test("missing, historical, technical, mismatched and corrupt documents are never written", async () => {
  const cases = [
    [() => undefined, "not_found"],
    [data => ({ ...data, kind: undefined, schemaVersion: 1 }), "unsupported_document"],
    [data => ({ ...data, kind: "contact-notification-technical-v1" }), "unsupported_document"],
    [data => ({ ...data, reference: "0".repeat(64) }), "reference_mismatch"],
    [data => ({ ...data, expiresAt: null }), "inconsistent_record"],
    [data => ({ ...data, adminOperations: [{ operationId: "x" }] }), "audit_inconsistent"],
    [data => ({ ...data, adminOperations: "x" }), "audit_inconsistent"],
  ];
  for (const [change, code] of cases) {
    const item = await received(), path = `contactRequests/${item.reference}`, changed = change(item.data());
    if (changed) item.db.documents.set(path, changed); else item.db.documents.delete(path);
    const writes = item.db.writes.length;
    await assert.rejects(item.perform({ type: "classify_spam" }, 0), failure(code));
    await assert.rejects(admin.getRequest(item.db, item.reference), failure(code));
    assert.equal(item.db.writes.length, writes); assert.equal(item.db.documents.get(path), changed);
  }
});

test("malformed requests and rejected domain operations write nothing", async () => {
  const item = await received(), stored = item.data();
  item.db.at(T0 + DAY);
  const base = { reference: item.reference, operationId: randomUUID(), expectedRevision: 0, performedBy: "test-operator", operation: { type: "classify_spam" } };
  for (const changes of [
    { reference: "../x" }, { reference: undefined }, { operationId: "x" }, { expectedRevision: -1 }, { expectedRevision: "0" }, { performedBy: "persona@example.com" },
    { operation: null }, { operation: { type: "delete" } }, { operation: { type: "classify_spam", note: "x" } }, { operation: { type: "close" } }, { now: T0 },
  ]) await assert.rejects(admin.performOperation(item.db, { ...base, ...changes }), failure("invalid_request"));
  await assert.rejects(admin.performOperation(item.db, null), failure("invalid_request"));
  await assert.rejects(item.perform({ type: "close", outcome: "won" }, 0), failure("invalid_transition"));
  await assert.rejects(item.perform({ type: "close", outcome: "other" }, 0), failure("invalid_input"));
  await assert.rejects(item.perform(contact(T0 + DAY + 1), 0), failure("future_event"));
  await assert.rejects(item.perform({ type: "apply_hold", reasonCode: "legal_review", holdReference: "a@b.c" }, 0), failure("invalid_input"));
  assert.equal(item.data(), stored);
});

test("a full audit trail blocks new operations without losing history", async () => {
  const item = await received();
  item.db.at(T0 + DAY);
  await item.perform(contact(T0 + DAY), 0);
  const [entry] = item.data().adminOperations;
  const adminOperations = Array.from({ length: admin.MAX_OPERATIONS }, () => ({ ...entry, operationId: randomUUID() }));
  item.db.documents.set(`contactRequests/${item.reference}`, { ...item.data(), adminOperations });
  await assert.rejects(item.perform(contact(T0 + DAY), admin.MAX_OPERATIONS), failure("audit_limit_reached"));
  assert.equal(item.data().adminOperations, adminOperations);
});

test("lists filter by status and due review, report inconsistencies and exclude other documents", async () => {
  const db = fakeDb();
  const fresh = await received(db), active = await received(db, T0 + 1), held = await received(db, T0 + 2), broken = await received(db, T0 + 3);
  db.documents.set("contactRequests/notify-dev-x", { kind: "contact-notification-technical-v1", businessStatus: "active" });
  db.documents.set("contactRequests/historical", { schemaVersion: 1, businessStatus: "new" });
  db.at(T0 + DAY);
  await active.perform(contact(T0 + DAY), 0);
  await held.perform({ type: "apply_hold", reasonCode: "legal_review", holdReference: "CASE-1" }, 0);
  db.documents.set(`contactRequests/${broken.reference}`, { ...broken.data(), expiresAt: null });
  const list = async filter => { const result = await admin.listRequests(db, filter); return [result.requests.map(r => r.reference), result.inconsistent, result.truncated]; };
  assert.deepEqual(await list({ status: "new" }), [[fresh.reference, held.reference], [broken.reference], false]);
  const commercialDue = Date.parse("2027-03-01T10:00:00.123Z"), legalDue = T0 + 91 * DAY;
  for (const [review, due, item] of [["commercial", commercialDue, active], ["legal", legalDue, held]]) {
    db.at(due - 1); assert.deepEqual(await list({ review }), [[], [], false]);
    db.at(due); assert.deepEqual(await list({ review }), [[item.reference], [], false]);
  }
  for (const filter of [null, {}, { status: "other" }, { review: "x" }, { status: "new", review: "legal" }]) await assert.rejects(admin.listRequests(db, filter), failure("invalid_request"));
  for (let i = 0; i <= admin.LIST_LIMIT; i++) db.documents.set(`contactRequests/extra-${i}`, { ...fresh.data(), reference: `extra-${i}` });
  const full = await admin.listRequests(db, { status: "new" });
  assert.equal(full.truncated, true); assert.ok(full.requests.length <= admin.LIST_LIMIT);
});

test("expiring requests with a pending notification are reported without changing them", async () => {
  const db = fakeDb(), due = await received(db), sent = await received(db), active = await received(db);
  db.documents.set(`contactRequests/${sent.reference}`, { ...sent.data(), notification: { ...sent.data().notification, state: "accepted" } });
  db.at(T0 + DAY);
  await active.perform(contact(T0 + DAY), 0);
  const stored = due.data(), notice = stored.expiresAt.toMillis() - 30 * DAY;
  const list = async time => (await admin.listRequests(db.at(time), { review: "notification" })).requests.map(r => r.reference);
  assert.deepEqual(await list(notice - 1), []);
  for (const time of [notice, notice + 400 * DAY]) assert.deepEqual(await list(time), [due.reference]);
  assert.equal(due.data(), stored);
});

const reference = "a".repeat(64);
const target = ["--reference", reference, "--expected-revision", "0"];
test("the command line accepts only complete, unambiguous and well-formed arguments", () => {
  const parsed = parseCommand(["interact", ...target, "--type", "call", "--occurred-at", "2026-12-20T15:30:00-06:00"]);
  assert.deepEqual(parsed.request.operation, { type: "record_interaction", interactionType: "call", occurredAt: Date.parse("2026-12-20T21:30:00Z") });
  assert.equal(parsed.request.performedBy, "local-emulator-operator");
  assert.deepEqual(parseCommand(["list", "--status", "new"]), { command: "list", options: { status: "new" } });
  for (const argv of [[], ["help"], ["--help"]]) assert.equal(parseCommand(argv).command, "help");
  for (const command of ["delete", "constructor", "__proto__"]) assert.throws(() => parseCommand([command]), failure("unknown_command"));
  for (const argv of [
    ["show"], ["show", "--reference"], ["show", "--reference", reference, "extra"], ["show", "--reference", reference, "--reference", reference],
    ["spam", "--reference", reference], ["spam", ...target, "--outcome", "won"], ["spam", ...target, "--operation-id", "x"],
    ["spam", "--reference", reference, "--expected-revision", "1.5"], ["close", ...target], ["close", ...target, "--outcome", ""],
    ...["2026-12-20", "2026-12-20T15:30:00", "2026-02-30T10:00:00Z", "ayer"].map(date => ["interact", ...target, "--type", "call", "--occurred-at", date]),
  ]) assert.throws(() => parseCommand(argv), failure("invalid_arguments"), argv.join(" "));
});

test("the command line refuses cloud, production and alternate-credential environments", async () => {
  assertLocalEnvironment({});
  assertLocalEnvironment({ APP_ENV: "local", FIRESTORE_EMULATOR_HOST: "127.0.0.1:8280", CONTACT_FIRESTORE_PROJECT: "demo-estrada-contact" });
  for (const env of [
    { APP_ENV: "dev" }, { APP_ENV: "prd" }, { APP_BUILD_PROFILE: "public" }, { NODE_ENV: "production" }, { CONTACT_BACKEND: "firestore" },
    { CONTACT_FIRESTORE_PROJECT: "estrada-engineering-dev" }, { GOOGLE_CLOUD_PROJECT: "estrada-engineering-dev" },
    { FIRESTORE_EMULATOR_HOST: "firestore.googleapis.com:443" }, { GOOGLE_APPLICATION_CREDENTIALS: "key.json" }, { K_SERVICE: "x" }, { VERCEL: "1" },
  ]) {
    assert.throws(() => assertLocalEnvironment(env), failure("incompatible_environment"));
    const errors = [];
    assert.equal(await run(["list", "--status", "new"], env, { err: text => errors.push(text), open: () => assert.fail("connected") }), 1);
    assert.match(errors.join(), /incompatible_environment/);
  }
});

test("the command line runs operations without exposing personal data or raw errors", async () => {
  const item = await received(), out = [], errors = [];
  item.db.at(T0 + DAY);
  const cli = (...argv) => run(argv, {}, { out: text => out.push(text), err: text => errors.push(text), open: async () => item.db });
  const ref = ["--reference", item.reference], id = randomUUID();
  assert.equal(await cli("close", ...ref, "--expected-revision", "0", "--outcome", "rejected", "--operation-id", id), 0);
  assert.equal(JSON.parse(out.at(-1)).lifecycle.expiresAt, new Date(T0 + 31 * DAY).toISOString());
  assert.ok(errors.includes(`operationId: ${id}`));
  assert.equal(await cli("close", ...ref, "--expected-revision", "0", "--outcome", "rejected", "--operation-id", id), 0);
  assert.equal(JSON.parse(out.at(-1)).duplicate, true);
  assert.equal(await cli("show", ...ref), 0);
  assert.equal(await cli("list", "--status", "closed"), 0);
  assert.equal(JSON.parse(out.at(-1)).requests[0].reference, item.reference);
  assert.equal(await cli("pending", "--review", "legal"), 0);
  assert.equal(await cli("spam", ...ref, "--expected-revision", "1"), 1);
  assert.match(errors.at(-1), /invalid_transition/);
  assert.equal(await run(["show", ...ref], {}, { err: text => errors.push(text), open: async () => { throw new Error("secret persona@example.com"); } }), 1);
  assert.match(errors.at(-1), /operation_failed/);
  assert.equal(await cli("help"), 0); assert.equal(out.at(-1), help);
  const everything = [...out, ...errors].join("\n");
  for (const value of [valid.name, valid.email, valid.description, "payloadHash", "requestHash"]) assert.ok(!everything.includes(value), value);
});

test("administration stays outside the public route and the container image", () => {
  for (const file of ["src/app/api/contact/route.ts", "src/lib/contact/server/handler.ts", "src/lib/contact/server/store.ts", "src/lib/contact/server/lifecycle-record.ts"]) {
    assert.doesNotMatch(fs.readFileSync(file, "utf8"), /from "[^"]*\/admin"/);
  }
  for (const profile of ["public", "review"]) {
    const files = allowedFiles(profile);
    for (const name of ["lifecycle", "lifecycle-record", "store"]) assert.ok(files.includes(`src/lib/contact/server/${name}.ts`));
    assert.ok(!files.some(file => /contact\/server\/admin|contact-admin|contact-notification/.test(file)));
  }
});

// --- Notification operations ---------------------------------------------------

const MINUTE = 60_000;
const cycle = { attempts: 4, firstAttemptAt: T0 + 5, payloadHash: "a".repeat(64), ambiguous: true };
const history = { dedupAnchorAt: T0 + 5, everAmbiguous: true };
const done = { ...cycle, ...history, finishedAt: T0 + 6 };
const states = {
  held: { attempts: 0 }, queued: { attempts: 0 }, retry: { ...cycle, ...history, retryAt: T0 + 7 },
  processing: { ...cycle, ...history, leaseUntil: T0 + 7, token: randomUUID() },
  accepted: { ...done, providerId: "simulated" }, failed: done, manual_review: done, suppressed: { attempts: 0, finishedAt: T0 + 6, reason: "spam" },
};
const requeue = (acceptDuplicateRisk = false) => ({ type: "notification_requeue", acceptDuplicateRisk });
const notificationOperations = [
  [{ type: "notification_release" }, ["held"], "queued"],
  [requeue(), ["manual_review", "failed", "suppressed"], "queued"],
  [{ type: "notification_confirm" }, ["manual_review"], "accepted"],
  [{ type: "notification_abandon" }, ["manual_review"], "failed"],
];
async function notified(state, notification = states[state], fields = {}, db = fakeDb()) {
  const item = await received(db);
  item.set = changes => item.db.documents.set(`contactRequests/${item.reference}`, { ...item.data(), ...changes });
  item.set({ ...fields, notification: { eventId: `${item.reference}:contact.v1`, createdAt: T0, state, ...notification } });
  item.db.at(T0 + 60 * MINUTE);
  return item;
}

test("each notification operation accepts only its source states and never touches processing", async () => {
  for (const [operation, sources, next] of notificationOperations) for (const state of Object.keys(states)) {
    const item = await notified(state), before = item.data(), writes = item.db.writes.length;
    if (sources.includes(state)) {
      assert.equal((await item.perform(operation, 0)).revision, 1, `${operation.type} ${state}`);
      assert.equal(item.data().notification.state, next);
    } else {
      await assert.rejects(item.perform(operation, 0), failure("invalid_notification_state"), `${operation.type} ${state}`);
      assert.equal(item.data(), before); assert.equal(item.db.writes.length, writes);
    }
  }
});

test("technical, historical and inconsistent documents are rejected without writing", async () => {
  const other = { eventId: "other", createdAt: T0, ...done };
  for (const [operation, [state]] of notificationOperations) for (const [change, code] of [
    [() => ({ kind: "contact-notification-technical-v1" }), "unsupported_document"],
    [() => ({ kind: undefined, schemaVersion: 1 }), "unsupported_document"],
    [() => ({ reference: "0".repeat(64) }), "reference_mismatch"],
    [() => ({ notification: undefined }), "notification_inconsistent"],
    [() => ({ notification: { ...other, state } }), "notification_inconsistent"],
    [data => ({ notification: { ...data.notification, unexpected: true } }), "notification_inconsistent"],
    [data => ({ notification: { ...data.notification, attempts: 9 } }), "notification_inconsistent"],
    [data => ({ notification: { ...data.notification, state: "other" } }), "invalid_notification_state"],
  ]) {
    const item = await notified(state);
    item.set(change(item.data()));
    const before = item.data(), writes = item.db.writes.length;
    await assert.rejects(item.perform(operation, 0), failure(code), `${operation.type} ${code}`);
    assert.equal(item.data(), before); assert.equal(item.db.writes.length, writes);
  }
  for (const [operation, state] of [[{ type: "notification_release" }, "held"], [requeue(), "failed"]]) {
    const item = await notified(state, undefined, { email: "persona@example.com\r\nBcc: otra@example.com" }), before = item.data();
    await assert.rejects(item.perform(operation, 0), failure("invalid_request_fields"));
    assert.equal(item.data(), before);
  }
});

test("a release leaves a first delivery with its original creation date", async () => {
  const item = await notified("held");
  await item.perform({ type: "notification_release" }, 0);
  assert.deepEqual(item.data().notification, { eventId: `${item.reference}:contact.v1`, state: "queued", attempts: 0, createdAt: T0 });
});

test("a requeue starts a new cycle, keeps the history and counts itself", async () => {
  const item = await notified("manual_review");
  const expected = { eventId: `${item.reference}:contact.v1`, state: "queued", attempts: 0, createdAt: T0, payloadHash: cycle.payloadHash, duplicateRiskAccepted: false, ...history };
  await item.perform(requeue(), 0);
  assert.deepEqual(item.data().notification, { ...expected, requeueCount: 1 });
  item.set({ notification: { ...expected, requeueCount: 1, ...cycle, state: "failed", ambiguous: false, firstAttemptAt: T0 + 30 * MINUTE, finishedAt: T0 + 31 * MINUTE } });
  await item.perform(requeue(), 1);
  assert.deepEqual(item.data().notification, { ...expected, requeueCount: 2 });
  // An acceptance covers only the cycle of its own requeue.
  for (const [revision, accepted] of [[2, true], [3, false]]) {
    item.set({ notification: { ...item.data().notification, ...cycle, state: "manual_review", finishedAt: T0 + 32 * MINUTE } });
    await item.perform(requeue(accepted), revision);
    assert.deepEqual(item.data().notification, { ...expected, requeueCount: revision + 1, duplicateRiskAccepted: accepted });
  }
  // Documents without recorded history use the first attempt and ambiguity of their only cycle.
  const old = await notified("manual_review", { ...cycle, finishedAt: T0 + 6 });
  await old.perform(requeue(), 0);
  assert.deepEqual(old.data().notification, { ...expected, eventId: `${old.reference}:contact.v1`, requeueCount: 1 });
});

test("the duplicate rule depends on past ambiguity and on the exact limit of the window", async () => {
  const limit = history.dedupAnchorAt + conservativeDedupWindowMs;
  assert.equal(conservativeDedupWindowMs, 20 * 60 * MINUTE);
  for (const [everAmbiguous, time, allowed] of [[false, limit + 365 * DAY, true], [true, limit - 1, true], [true, limit, false], [true, limit + DAY, false]]) {
    const item = await notified("failed", { ...done, ambiguous: false, everAmbiguous }), before = item.data();
    item.db.at(time);
    if (allowed) await item.perform(requeue(), 0);
    else {
      await assert.rejects(item.perform(requeue(), 0), failure("duplicate_risk_not_accepted"));
      assert.equal(item.data(), before);
      await item.perform(requeue(true), 0);
    }
    assert.equal(item.data().adminOperations[0].notification.acceptDuplicateRisk, !allowed);
    assert.equal(item.data().notification.dedupAnchorAt, history.dedupAnchorAt); assert.equal(item.data().notification.everAmbiguous, everAmbiguous);
  }
  const unknown = await notified("manual_review", { attempts: 0, finishedAt: T0, everAmbiguous: true });
  await assert.rejects(unknown.perform(requeue(), 0), failure("duplicate_risk_not_accepted"));
});

test("a suppressed notification can be requeued only after the spam is corrected", async () => {
  const item = await notified("suppressed");
  await item.perform({ type: "classify_spam" }, 0);
  const suppressed = item.data().notification;
  await assert.rejects(item.perform(requeue(true), 1), failure("request_still_spam"));
  await item.perform({ type: "correct_spam", reasonCode: "classification_error" }, 1);
  assert.equal(item.data().notification, suppressed);
  await item.perform(requeue(), 2);
  assert.equal(item.data().notification.state, "queued"); assert.equal(item.data().notification.requeueCount, 1);
});

test("a manual resolution records its origin without provider ID or technical expiry", async () => {
  for (const [type, state, resolution] of [["notification_confirm", "accepted", "manual_confirm"], ["notification_abandon", "failed", "manual_abandon"]]) {
    const item = await notified("manual_review"), { notification: before, expiresAt } = item.data();
    await item.perform({ type }, 0);
    assert.deepEqual(item.data().notification, { ...before, state, resolution, finishedAt: T0 + 60 * MINUTE });
    assert.equal(item.data().expiresAt, expiresAt);
  }
});

test("notification operations change nothing but the notification and the audit trail", async () => {
  for (const [operation, [state]] of notificationOperations) {
    const item = await notified(state);
    await item.perform(contact(T0 + MINUTE), 0);
    await item.perform({ type: "apply_hold", reasonCode: "legal_review", holdReference: "CASE-1" }, 1);
    const before = item.data();
    item.db.at(T0 + 2 * 60 * MINUTE);
    const result = await item.perform(operation, 2), after = item.data();
    assert.deepEqual(Object.keys(after).sort(), Object.keys(before).sort());
    for (const field of Object.keys(before)) if (!["notification", "adminOperations"].includes(field)) assert.equal(after[field], before[field], field);
    assert.equal(result.lifecycle.updatedAt, T0 + 60 * MINUTE);
    const { operationId, requestHash, performedAt, ...entry } = after.adminOperations[2];
    assert.deepEqual(entry, {
      operationType: operation.type, performedBy: "test-operator", previousStatus: "active", newStatus: "active", reasonCode: null,
      notification: { previousState: state, newState: after.notification.state, acceptDuplicateRisk: false },
    });
    assert.ok(operationId && requestHash); assert.equal(performedAt.toMillis(), T0 + 2 * 60 * MINUTE);
    for (const value of Object.values(valid)) if (typeof value === "string") assert.ok(!JSON.stringify([result, after.adminOperations]).includes(value));
  }
});

test("notification operations share deduplication, revisions and the audit limit", async () => {
  const item = await notified("manual_review"), id = randomUUID();
  await item.perform(requeue(), 0, id);
  const stored = item.data();
  assert.equal((await item.perform(requeue(), 0, id)).duplicate, true);
  await assert.rejects(item.perform(requeue(true), 1, id), failure("operation_conflict"));
  await assert.rejects(item.perform({ type: "notification_confirm" }, 0), failure("revision_conflict"));
  assert.equal(item.data(), stored);
  const [entry] = stored.adminOperations;
  const adminOperations = Array.from({ length: admin.MAX_OPERATIONS }, () => ({ ...entry, operationId: randomUUID() }));
  item.set({ adminOperations, notification: { ...stored.notification, ...done, state: "manual_review" } });
  const full = item.data();
  await assert.rejects(item.perform(requeue(), admin.MAX_OPERATIONS), failure("audit_limit_reached"));
  assert.equal(item.data(), full);
});

test("the notification review classifies deliveries with the job's own validation", async () => {
  const db = fakeDb(), add = (state, notification, fields) => notified(state, notification, fields, db);
  const held = await add("held"), queued = await add("queued"), retry = await add("retry"), suppressed = await add("suppressed");
  const review = await add("manual_review"), clean = await add("manual_review", { ...done, ambiguous: false, everAmbiguous: false });
  const late = await add("manual_review", { ...done, attempts: 0, reason: "dedup_window_expired", requeueCount: 1, duplicateRiskAccepted: false });
  const released = await add("held");
  await add("processing"); await add("accepted"); await add("failed");
  const badEmail = { email: "persona@example.com\r\nBcc: otra@example.com" };
  const invalidQueued = await add("queued", undefined, badEmail), invalidHeld = await add("held", undefined, badEmail);
  const unknown = await add("queued", { attempts: 0, unexpected: true }), foreign = await add("retry", { ...states.retry, eventId: "other" });
  const stored = new Map(db.documents);
  const list = async time => (await admin.listRequests(db.at(time), { review: "notification" })).notifications;
  const limit = T0 + admin.QUEUE_DELAY_NOTICE;
  assert.deepEqual((await list(limit)).queued, []);
  assert.deepEqual((await list(limit + 1)).queued, [{ reference: queued.reference, ageMinutes: 30 }]);
  const result = await list(history.dedupAnchorAt + conservativeDedupWindowMs);
  assert.deepEqual(result.held, [held.reference, released.reference]);
  assert.deepEqual(result.retry, [retry.reference]); assert.deepEqual(result.suppressed, [suppressed.reference]);
  assert.deepEqual(result.manualReview, [
    { reference: review.reference, anchorAgeMinutes: 1200, requiresAcceptDuplicateRisk: true, dedupWindowExpired: false },
    { reference: clean.reference, anchorAgeMinutes: 1200, requiresAcceptDuplicateRisk: false, dedupWindowExpired: false },
    { reference: late.reference, anchorAgeMinutes: 1200, requiresAcceptDuplicateRisk: true, dedupWindowExpired: true },
  ]);
  assert.deepEqual(result.skipped, [
    { reference: invalidQueued.reference, state: "queued", reason: "invalid_request" },
    { reference: invalidHeld.reference, state: "held", reason: "invalid_request" },
    { reference: unknown.reference, state: "queued", reason: "invalid_notification" },
    { reference: foreign.reference, state: "retry", reason: "not_authorized" },
  ]);
  assert.ok([...stored].every(([path, data]) => db.documents.get(path) === data));
  // The wait of a released request starts at its release, not at its creation.
  db.at(T0 + DAY); await released.perform({ type: "notification_release" }, 0);
  const waiting = async time => (await list(time)).queued.some(item => item.reference === released.reference);
  assert.equal(await waiting(T0 + DAY + admin.QUEUE_DELAY_NOTICE), false);
  assert.equal(await waiting(T0 + DAY + admin.QUEUE_DELAY_NOTICE + 1), true);
});

test("the command line parses notification commands and keeps their output opaque", async () => {
  for (const [command, operation] of [
    [["notification-release"], { type: "notification_release" }], [["notification-confirm"], { type: "notification_confirm" }], [["notification-abandon"], { type: "notification_abandon" }],
    [["notification-requeue"], requeue()], [["notification-requeue", "--accept-duplicate-risk"], requeue(true)],
  ]) {
    const [name, ...flags] = command;
    assert.deepEqual(parseCommand([name, ...target, ...flags]).request.operation, operation);
    assert.ok(help.includes(name));
  }
  for (const argv of [
    ["notification-release", "--expected-revision", "0"], ["notification-release", ...target, "--accept-duplicate-risk"],
    ["notification-requeue", ...target, "--accept-duplicate-risk=yes"], ["notification-requeue", ...target, "--accept-duplicate-risk", "--accept-duplicate-risk"],
    ["notification-release", "--status", "new"],
  ]) assert.throws(() => parseCommand(argv), failure("invalid_arguments"), argv.join(" "));

  const item = await notified("manual_review"), out = [], errors = [];
  item.db.at(T0 + DAY);
  const cli = (...argv) => run(argv, {}, { out: text => out.push(text), err: text => errors.push(text), open: async () => item.db });
  const args = ["notification-requeue", "--reference", item.reference, "--expected-revision", "0"];
  assert.equal(await cli(...args), 1); assert.match(errors.at(-1), /duplicate_risk_not_accepted/);
  assert.equal(await cli("pending", "--review", "notification"), 0);
  assert.equal(JSON.parse(out.at(-1)).notifications.manualReview[0].requiresAcceptDuplicateRisk, true);
  assert.equal(await cli(...args, "--accept-duplicate-risk"), 0);
  assert.deepEqual(JSON.parse(out.at(-1)).operations[0].notification, { previousState: "manual_review", newState: "queued", acceptDuplicateRisk: true });
  assert.match(errors.at(-1), /riesgo de duplicado/);
  const everything = [...out, ...errors].join("\n");
  for (const value of [valid.name, valid.email, valid.company, valid.description, "payloadHash", "requestHash"]) assert.ok(!everything.includes(value), value);
});
