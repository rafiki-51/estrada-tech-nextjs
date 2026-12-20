import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, beforeEach, test } from "node:test";
import { Firestore } from "@google-cloud/firestore";
import { loadServer, run } from "../scripts/contact-admin.mjs";
import { processContactNotificationBatch } from "../scripts/contact-notification-job.mjs";

// Explicit integration suite: run via npm run test:contact. The batch is called
// with a fake send; main() keeps rejecting FIRESTORE_EMULATOR_HOST.
if (process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8280") throw new Error("Loopback Firestore Emulator required");
const client = new Firestore({ projectId: "demo-estrada-contact", host: "127.0.0.1", port: 8280, ssl: false, preferRest: false });
after(() => client.terminate());

// Suites run in parallel on one emulator and a batch sees every pending document,
// so each test redirects the collections to names of its own.
let db, requests;
beforeEach(() => {
  const suffix = randomUUID();
  db = {
    collection: name => client.collection(`${name}-${suffix}`),
    runTransaction: (...args) => client.runTransaction(...args),
    getAll: (...args) => client.getAll(...args),
  };
  requests = db.collection("contactRequests");
});

const store = loadServer("src/lib/contact/server/store.ts");
const admin = loadServer("src/lib/contact/server/admin.ts");
const { PRIVACY_NOTICE } = loadServer("src/lib/contact/schema.ts");
const minute = 60_000;
const valid = { name: "Persona ficticia", email: "persona@example.com", company: "Ejemplo", service: "software-engineering", description: "Necesitamos una prueba ficticia del formulario corporativo.", consent: true };
const accepted = { kind: "accepted", providerId: "simulated-id" };
const data = async id => (await requests.doc(id).get()).data();

async function request({ queued = true, age = minute, fields } = {}) {
  const { reference } = await store.persistContact(db, valid, "home", PRIVACY_NOTICE.version, randomUUID(), randomUUID(), "key", Date.now() - age, undefined, queued);
  if (fields) await requests.doc(reference).update(fields);
  return reference;
}
async function technical() {
  const id = `notify-dev-${randomUUID()}`;
  await requests.doc(id).create({ kind: "contact-notification-technical-v1", environment: "dev", notification: { eventId: id, state: "queued", attempts: 0, createdAt: 1 } });
  return id;
}
const classify = (reference, expectedRevision = 0) => admin.performOperation(db, { reference, operationId: randomUUID(), expectedRevision, performedBy: "test-operator", operation: { type: "classify_spam" } });
async function batch(send, { commercial = true, offset = 0 } = {}) {
  const logs = [];
  await processContactNotificationBatch({ db, commercial, clock: () => Date.now() + offset, log: entry => logs.push(entry), send });
  return logs;
}
const of = (logs, id) => logs.find(entry => entry.id === id);

test("the commercial switch decides which queued documents the batch processes", async () => {
  const commercial = await request(), event = await technical(), before = await data(commercial);
  const off = await batch(() => accepted, { commercial: false });
  assert.equal(of(off, event).state, "accepted"); assert.equal(of(off, commercial), undefined);
  assert.deepEqual(await data(commercial), before);
  assert.deepEqual(of(await batch(() => accepted), commercial), { id: commercial, kind: "commercial", state: "accepted" });
});

test("a queued request is sent once and only its notification changes", async () => {
  const held = await request({ queued: false }), id = await request(), before = await data(id), untouched = await data(held), sent = [];
  const send = args => { sent.push([args.eventId, args.body]); return sent.length === 1 ? { kind: "retry", ambiguous: true } : accepted; };
  assert.equal(of(await batch(send), id).state, "retry");
  assert.equal(of(await batch(send, { offset: 2 * minute }), id).state, "accepted");
  assert.equal(sent.length, 2); assert.equal(sent[0][0], `${id}:contact.v1`); assert.deepEqual(sent[0], sent[1]);
  assert.equal(JSON.parse(sent[0][1]).reply_to, valid.email);
  const { notification, ...root } = await data(id), { notification: created, ...original } = before;
  assert.deepEqual(root, original);
  assert.equal(notification.createdAt, created.createdAt); assert.equal(notification.attempts, 2);
  assert.deepEqual(await data(held), untouched);
  assert.equal(of(await batch(send, { offset: 4 * minute }), id), undefined);
});

test("an invalid request at the head of the queue is skipped unchanged", async () => {
  const broken = await request({ age: 10 * minute, fields: { email: "persona@example.com\r\nBcc: otra@example.com" } });
  const before = await data(broken), id = await request(), logs = await batch(() => accepted);
  assert.deepEqual(of(logs, broken), { id: broken, kind: "commercial", state: "ineligible", reason: "invalid_request" });
  assert.equal(of(logs, id).state, "accepted");
  assert.deepEqual(await data(broken), before);
  for (const value of Object.values(valid)) if (typeof value === "string") assert.ok(!JSON.stringify(logs).includes(value));
});

test("a spam classification suppresses a queued request and keeps its lifecycle", async () => {
  const id = await request();
  await classify(id);
  const before = await data(id);
  assert.equal(of(await batch(() => assert.fail("spam reached provider")), id).state, "suppressed");
  const { notification, ...root } = await data(id), { notification: created, ...original } = before;
  assert.deepEqual(root, original);
  assert.equal(notification.reason, "spam"); assert.equal(notification.attempts, 0); assert.equal(notification.createdAt, created.createdAt);
});

test("spam after an ambiguous attempt requires review; spam during a send does not cancel it", async () => {
  const ambiguous = await request();
  assert.equal(of(await batch(() => ({ kind: "retry", ambiguous: true })), ambiguous).state, "retry");
  await classify(ambiguous);
  assert.equal(of(await batch(() => assert.fail("spam reached provider"), { offset: 2 * minute }), ambiguous).state, "manual_review");
  const sending = await request();
  assert.equal(of(await batch(async () => { await classify(sending); return accepted; }), sending).state, "accepted");
  const stored = await data(sending);
  assert.equal(stored.businessStatus, "spam"); assert.equal(stored.notification.state, "accepted");
});

test("concurrent batches send each request once", async () => {
  const id = await request(), sent = [];
  const send = ({ eventId }) => { sent.push(eventId); return accepted; };
  await Promise.all([batch(send), batch(send), batch(send)]);
  assert.deepEqual(sent, [`${id}:contact.v1`]);
  assert.equal((await data(id)).notification.state, "accepted");
});

// --- Local operation, end to end ---------------------------------------------

const hour = 60 * minute;
const operate = (reference, operation, expectedRevision = 0) => admin.performOperation(db, { reference, operationId: randomUUID(), expectedRevision, performedBy: "test-operator", operation });
const requeue = (acceptDuplicateRisk = false) => ({ type: "notification_requeue", acceptDuplicateRisk });
const rejectedWith = code => error => error.code === code;
/** Spends a whole cycle on unconfirmed attempts; `start` places the first one in the past. */
async function exhaust(id, start, sent = []) {
  const states = [];
  for (const delay of [0, 1.5, 4, 8.5]) {
    const logs = await batch(args => { sent.push([args.eventId, args.body]); throw new Error("simulated timeout"); }, { offset: start + delay * minute });
    states.push(of(logs, id).state);
  }
  assert.deepEqual(states, ["retry", "retry", "retry", "manual_review"]);
  return sent;
}

test("unconfirmed attempts end in review and a requeue within the window repeats key and payload", async () => {
  const id = await request(), sent = await exhaust(id, -hour), before = await data(id);
  await operate(id, requeue());
  assert.equal((await data(id)).notification.requeueCount, 1);
  assert.deepEqual(of(await batch(args => { sent.push([args.eventId, args.body]); return accepted; }), id), { id, kind: "commercial", state: "accepted" });
  assert.equal(sent.length, 5); assert.equal(new Set(sent.map(item => JSON.stringify(item))).size, 1);
  const { notification, adminOperations, ...root } = await data(id), { notification: reviewed, ...original } = before;
  assert.deepEqual(root, original); assert.equal(adminOperations.length, 1);
  for (const field of ["eventId", "createdAt", "payloadHash", "dedupAnchorAt", "everAmbiguous"]) assert.equal(notification[field], reviewed[field], field);
  assert.equal(notification.attempts, 1); assert.ok(notification.firstAttemptAt > reviewed.firstAttemptAt);
});

test("after 20 hours a requeue needs an explicit and audited acceptance", async () => {
  const id = await request();
  await exhaust(id, -21 * hour);
  const before = await data(id);
  await assert.rejects(operate(id, requeue()), rejectedWith("duplicate_risk_not_accepted"));
  assert.deepEqual(await data(id), before);
  await operate(id, requeue(true));
  const { adminOperations, notification } = await data(id);
  assert.deepEqual(adminOperations[0].notification, { previousState: "manual_review", newState: "queued", acceptDuplicateRisk: true });
  assert.equal(notification.dedupAnchorAt, before.notification.dedupAnchorAt);
  assert.equal(of(await batch(() => accepted), id).state, "accepted");
});

test("confirm and abandon resolve a review without sending anything", async () => {
  for (const [type, state, resolution] of [["notification_confirm", "accepted", "manual_confirm"], ["notification_abandon", "failed", "manual_abandon"]]) {
    const id = await request();
    await exhaust(id, -hour);
    const { expiresAt } = await data(id);
    await operate(id, { type });
    const stored = await data(id);
    assert.equal(stored.notification.state, state); assert.equal(stored.notification.resolution, resolution); assert.equal(stored.notification.providerId, undefined);
    assert.deepEqual(stored.expiresAt, expiresAt);
    assert.equal(of(await batch(() => assert.fail("resolved event sent")), id), undefined);
  }
});

test("an old held request is sent only after its release", async () => {
  const id = await request({ queued: false, age: 10 * 24 * hour });
  assert.equal(of(await batch(() => assert.fail("held request sent")), id), undefined);
  await operate(id, { type: "notification_release" });
  assert.equal(of(await batch(() => accepted), id).state, "accepted");
  await assert.rejects(operate(id, { type: "notification_release" }, 1), rejectedWith("invalid_notification_state"));
});

test("a corrected spam is requeued without a flag and sent", async () => {
  const id = await request();
  await classify(id);
  assert.equal(of(await batch(() => assert.fail("spam reached provider")), id).state, "suppressed");
  await assert.rejects(operate(id, requeue(), 1), rejectedWith("request_still_spam"));
  await operate(id, { type: "correct_spam", reasonCode: "classification_error" }, 1);
  await operate(id, requeue(), 2);
  assert.equal(of(await batch(() => accepted), id).state, "accepted");
});

test("the command line lists an invalid request with its reason and never modifies it", async () => {
  const id = await request({ age: hour, fields: { service: "retired" } }), before = await data(id), out = [], errors = [];
  await batch(() => assert.fail("invalid request sent"));
  const cli = (...argv) => run(argv, {}, { out: text => out.push(text), err: text => errors.push(text), open: async () => ({ ...db, terminate: async () => {} }) });
  assert.equal(await cli("pending", "--review", "notification"), 0, errors.join());
  assert.deepEqual(JSON.parse(out[0]).notifications.skipped, [{ reference: id, state: "queued", reason: "invalid_request" }]);
  for (const value of [valid.name, valid.email, valid.description]) assert.ok(!out[0].includes(value));
  assert.deepEqual(await data(id), before);
});

test("requeues never overlap a send in progress and concurrent ones apply once", async () => {
  const sending = await request();
  const logs = await batch(async () => {
    await assert.rejects(operate(sending, requeue(true)), rejectedWith("invalid_notification_state"));
    return accepted;
  });
  assert.equal(of(logs, sending).state, "accepted");
  assert.equal((await data(sending)).adminOperations, undefined);

  const id = await request(), sent = [];
  await exhaust(id, -hour);
  const send = ({ eventId }) => { sent.push(eventId); return accepted; };
  const [first, second] = await Promise.allSettled([operate(id, requeue()), operate(id, requeue()), batch(send)]);
  assert.deepEqual([first.status, second.status].sort(), ["fulfilled", "rejected"]);
  assert.equal((first.reason ?? second.reason).code, "revision_conflict");
  await batch(send);
  assert.deepEqual(sent, [`${id}:contact.v1`]);
  const stored = await data(id);
  assert.equal(stored.notification.state, "accepted"); assert.equal(stored.notification.requeueCount, 1); assert.equal(stored.adminOperations.length, 1);
});

// exhaust() places the first attempt one hour ago, so the window ends in 19 hours.
const none = () => assert.fail("expired event reached provider");
async function stopped(id) {
  const { notification } = await data(id);
  assert.equal(notification.state, "manual_review"); assert.equal(notification.reason, "dedup_window_expired");
  const { manualReview } = (await admin.listRequests(db, { review: "notification" })).notifications;
  assert.deepEqual(manualReview.map(item => [item.reference, item.dedupWindowExpired]), [[id, true]]);
}

test("a requeue within the window is stopped if its send falls outside; an acceptance lasts one cycle", async () => {
  const id = await request();
  await exhaust(id, -hour);
  await operate(id, requeue());
  assert.deepEqual(of(await batch(none, { offset: 20 * hour }), id), { id, kind: "commercial", state: "manual_review", error: "dedup_window_expired" });
  await stopped(id);
  await operate(id, requeue(true), 1);
  assert.equal((await data(id)).notification.duplicateRiskAccepted, true);
  assert.equal(of(await batch(() => ({ kind: "review" }), { offset: 20 * hour }), id).state, "manual_review");
  assert.equal((await data(id)).notification.duplicateRiskAccepted, true);
  await operate(id, requeue(), 2);
  assert.equal((await data(id)).notification.duplicateRiskAccepted, false);
  assert.equal(of(await batch(none, { offset: 20 * hour }), id).state, "manual_review");
  await operate(id, requeue(true), 3);
  assert.equal(of(await batch(() => accepted, { offset: 20 * hour }), id).state, "accepted");
});

test("a retry that crosses the window is not sent", async () => {
  const id = await request();
  await exhaust(id, -hour);
  await operate(id, requeue());
  assert.equal(of(await batch(() => ({ kind: "retry", ambiguous: false }), { offset: 19 * hour - 2 * minute }), id).state, "retry");
  assert.equal(of(await batch(none, { offset: 19 * hour + minute }), id).state, "manual_review");
  await stopped(id);
});

test("a lease lost before the window ends is not sent again after it", async () => {
  const id = await request();
  await exhaust(id, -hour);
  await operate(id, requeue());
  let offset = 19 * hour - 2 * minute;
  // The result arrives after the lease, so the event stays in processing.
  await processContactNotificationBatch({ db, commercial: true, clock: () => Date.now() + offset, send: () => { offset += 3 * minute; return accepted; } });
  assert.equal((await data(id)).notification.state, "processing");
  assert.equal(of(await batch(none, { offset }), id).state, "manual_review");
  await stopped(id);
});

test("without ambiguity a late send is always allowed", async () => {
  const id = await request();
  assert.equal(of(await batch(() => ({ kind: "failed" })), id).state, "failed");
  await operate(id, requeue());
  assert.equal(of(await batch(() => accepted, { offset: 30 * hour }), id).state, "accepted");
});
