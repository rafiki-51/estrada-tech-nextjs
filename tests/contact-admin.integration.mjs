import { after, test } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { Firestore, Timestamp } from "@google-cloud/firestore";
import { loadServer, run } from "../scripts/contact-admin.mjs";

// Explicit integration suite: run via npm run test:contact.
if (process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8280") throw new Error("Loopback Firestore Emulator required");
const db = new Firestore({ projectId: "demo-estrada-contact", host: "127.0.0.1", port: 8280, ssl: false });
after(() => db.terminate());

const store = loadServer("src/lib/contact/server/store.ts");
const admin = loadServer("src/lib/contact/server/admin.ts");
const { PRIVACY_NOTICE } = loadServer("src/lib/contact/schema.ts");
const DAY = 86_400_000;
const valid = { name: "Persona ficticia", email: "persona@example.com", company: "Ejemplo", service: "software-engineering", description: "Necesitamos una prueba ficticia del formulario corporativo.", consent: true };
const failure = expected => error => error.code === expected;
// Requests are received in the past: operations are dated by the emulator.
async function received(age = DAY) {
  const key = randomUUID(), now = Date.now() - age;
  const receive = () => store.persistContact(db, valid, "home", PRIVACY_NOTICE.version, key, randomUUID(), "key", now);
  const { reference } = await receive(), ref = db.doc(`contactRequests/${reference}`);
  return {
    now, reference, receive, ref, data: async () => (await ref.get()).data(),
    perform: (operation, expectedRevision, operationId = randomUUID()) => admin.performOperation(db, { reference, operationId, expectedRevision, performedBy: "test-operator", operation }),
  };
}
const contact = occurredAt => ({ type: "record_interaction", interactionType: "call", occurredAt });

test("reception stores native timestamps that the administrative layer reads back", async () => {
  const item = await received(), data = await item.data();
  assert.equal(data.kind, "contact-request-v1"); assert.equal(data.schemaVersion, 2);
  assert.equal(data.createdAt, item.now); assert.equal(data.updatedAt, item.now);
  assert.ok(data.expiresAt instanceof Timestamp);
  assert.equal(data.lastCommercialInteractionAt.toMillis(), item.now);
  const view = await admin.getRequest(db, item.reference);
  assert.equal(view.revision, 0); assert.equal(view.lifecycle.expiresAt, data.expiresAt.toMillis());
  assert.ok(!JSON.stringify(view).includes(valid.email));
});

test("operations are dated by Firestore, audited atomically and preserve reception data", async () => {
  const item = await received(), original = await item.data(), start = Date.now() - 5000;
  await item.perform(contact(item.now + 1), 0);
  await item.perform({ type: "apply_hold", reasonCode: "legal_review", holdReference: "CASE-1" }, 1);
  await item.perform({ type: "close", outcome: "lost" }, 2);
  assert.equal((await item.data()).expiresAt, null);
  const result = await item.perform({ type: "lift_hold" }, 3), data = await item.data();
  assert.equal(result.revision, 4); assert.equal(data.adminOperations.length, 4);
  assert.ok(data.expiresAt instanceof Timestamp);
  assert.ok(data.updatedAt >= start && data.updatedAt <= Date.now() + 5000);
  assert.equal(data.adminOperations[3].performedAt.toMillis(), data.updatedAt);
  for (const field of [...Object.keys(valid), "reference", "source", "createdAt", "privacy", "idempotency", "notification"]) assert.deepEqual(data[field], original[field], field);
  assert.equal((await item.receive()).duplicate, true);
  assert.deepEqual(await item.data(), data);
});

test("concurrent operations on one revision commit exactly once", async () => {
  const item = await received();
  const results = await Promise.allSettled(["rejected", "abandoned", "rejected"].map(outcome => item.perform({ type: "close", outcome }, 0)));
  assert.equal(results.filter(r => r.status === "fulfilled").length, 1);
  for (const r of results) if (r.status === "rejected") assert.equal(r.reason.code, "revision_conflict");
  assert.equal((await item.data()).adminOperations.length, 1);
});

test("concurrent retries of one operation are deduplicated and cannot extend grace", async () => {
  const item = await received(), id = randomUUID(), close = { type: "close", outcome: "rejected" };
  const results = await Promise.all([1, 2, 3].map(() => item.perform(close, 0, id)));
  assert.equal(results.filter(r => !r.duplicate).length, 1);
  const data = await item.data();
  assert.equal((await item.perform(close, 0, id)).duplicate, true);
  await assert.rejects(item.perform({ ...close, outcome: "abandoned" }, 1, id), failure("operation_conflict"));
  assert.deepEqual(await item.data(), data);
});

test("deleted, historical and technical documents are rejected and left untouched", async () => {
  const item = await received();
  await item.ref.delete();
  await assert.rejects(item.perform({ type: "classify_spam" }, 0), failure("not_found"));
  assert.equal((await item.ref.get()).exists, false);
  for (const document of [
    { schemaVersion: 1, ...valid, createdAt: item.now, updatedAt: item.now, businessStatus: "new", closeOutcome: null },
    { kind: "contact-notification-technical-v1", environment: "test", notification: { state: "held" } },
  ]) {
    const reference = createHash("sha256").update(randomUUID()).digest("hex"), ref = db.doc(`contactRequests/${reference}`);
    await ref.set(document);
    await assert.rejects(admin.performOperation(db, { reference, operationId: randomUUID(), expectedRevision: 0, performedBy: "test-operator", operation: { type: "classify_spam" } }), failure("unsupported_document"));
    assert.deepEqual((await ref.get()).data(), document);
  }
});

test("pending reviews are listed through real queries without changing documents", async () => {
  const due = await received(400 * DAY), recent = await received();
  await due.perform(contact(due.now + DAY), 0);
  await recent.perform(contact(recent.now + 1), 0);
  const before = await due.data();
  const commercial = (await admin.listRequests(db, { review: "commercial" })).requests.map(r => r.reference);
  assert.ok(commercial.includes(due.reference)); assert.ok(!commercial.includes(recent.reference));
  await recent.perform({ type: "apply_hold", reasonCode: "legal_dispute", holdReference: "CASE-2" }, 1);
  const legal = (await admin.listRequests(db, { review: "legal" })).requests.map(r => r.reference);
  assert.ok(!legal.includes(recent.reference));
  assert.deepEqual(await due.data(), before);
  const expired = await received(400 * DAY);
  const expiring = (await admin.listRequests(db, { review: "notification" })).requests.map(r => r.reference);
  assert.ok(expiring.includes(expired.reference));
  for (const other of [due, recent]) assert.ok(!expiring.includes(other.reference));
});

test("the command line connects to the emulator and completes an operation", async () => {
  const item = await received(), out = [], errors = [];
  const cli = (...argv) => run(argv, process.env, { out: text => out.push(text), err: text => errors.push(text) });
  assert.equal(await cli("spam", "--reference", item.reference, "--expected-revision", "0"), 0, errors.join());
  assert.equal(await cli("show", "--reference", item.reference), 0);
  assert.equal(JSON.parse(out.at(-1)).lifecycle.businessStatus, "spam");
  assert.ok(!out.join().includes(valid.email));
});
