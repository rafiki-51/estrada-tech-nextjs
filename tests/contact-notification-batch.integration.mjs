import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, beforeEach, test } from "node:test";
import { Firestore } from "@google-cloud/firestore";
import { loadServer } from "../scripts/contact-admin.mjs";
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
