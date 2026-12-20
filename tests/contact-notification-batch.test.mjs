import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { test } from "node:test";
import { Timestamp } from "@google-cloud/firestore";
import { conservativeDedupWindowMs } from "../scripts/contact-notification-event.mjs";
import {
  jobConfig,
  processContactNotification,
  processContactNotificationBatch,
} from "../scripts/contact-notification-job.mjs";

const minute = 60_000;
const retention = 30 * 24 * 60 * minute;
const request = { name: "Persona ficticia", email: "persona@example.com", company: "Ejemplo", service: "software-engineering", description: "Necesitamos una prueba ficticia del formulario." };

function fixture() {
  const documents = new Map();
  const reads = [];
  const claims = [];
  const writes = [];
  const updated = [];
  const logs = [];
  const field = (data, path) => path.split(".").reduce((value, key) => value?.[key], data);
  let now = 10 * minute;
  let elapsed = 0;
  let beforeRead = () => {};

  function query(filters = [], order) {
    return {
      doc: id => ({ id }),
      where: (path, op, value) => query([...filters, [path, op, value]], order),
      orderBy: path => query(filters, path),
      limit: limit => ({
        select: () => ({
          async get() {
            reads.push({ filters, order, limit });
            const docs = [...documents]
              .filter(([, data]) => field(data, order) !== undefined && filters.every(([path, op, value]) =>
                op === "==" ? field(data, path) === value : field(data, path) <= value))
              .sort(([, a], [, b]) => field(a, order) - field(b, order))
              .slice(0, limit)
              .map(([id]) => ({ id }));
            return { docs };
          },
        }),
      }),
    };
  }

  const db = {
    collection: name => {
      assert.equal(name, "contactRequests");
      return query();
    },
    runTransaction: callback => callback({
      get: async ({ id }) => {
        claims.push(id);
        beforeRead(id);
        return { data: () => documents.get(id) };
      },
      update: ({ id }, data) => {
        writes.push(id);
        updated.push([id, Object.keys(data)]);
        Object.assign(documents.get(id), data);
      },
    }),
  };
  const clock = () => now;
  return {
    reads, claims, writes, updated, logs,
    commercial(fields = {}, notification = {}) {
      const id = createHash("sha256").update(randomUUID()).digest("hex");
      documents.set(id, {
        reference: id, kind: "contact-request-v1", schemaVersion: 2, businessStatus: "new", ...request,
        createdAt: now, updatedAt: now, lastCommercialInteractionAt: Timestamp.fromMillis(now), expiresAt: Timestamp.fromMillis(99 * retention),
        retentionHold: { active: true, reasonCode: "legal_review" }, adminOperations: [{ operationId: "x" }],
        ...fields, notification: { eventId: `${id}:contact.v1`, state: "queued", attempts: 0, createdAt: now, ...notification },
      });
      return id;
    },
    add(notification = {}, fields = {}) {
      const id = `notify-dev-${randomUUID()}`;
      documents.set(id, {
        kind: "contact-notification-technical-v1", environment: "dev", ...fields,
        notification: { state: "queued", attempts: 0, createdAt: now, ...notification, eventId: id },
      });
      return id;
    },
    state: id => documents.get(id).notification,
    data: id => documents.get(id),
    advance: duration => { now += duration; elapsed += duration; },
    beforeRead: callback => { beforeRead = callback; },
    manual: (eventId, send) => processContactNotification({ db, eventId, clock, send }),
    batch: (send, commercial) => processContactNotificationBatch({ db, clock, send, commercial, elapsedClock: () => elapsed, log: entry => logs.push(entry) }),
  };
}

const accepted = { kind: "accepted", providerId: "fake-id" };

test("batch requires explicit DEV/REVIEW activation and excludes a manual ID", () => {
  const env = {
    APP_ENV: "dev", APP_BUILD_PROFILE: "review", NODE_ENV: "production",
    CLOUD_RUN_JOB: "estrada-contact-notifications-dev", CLOUD_RUN_EXECUTION: "test",
    CLOUD_RUN_TASK_COUNT: "1", CLOUD_RUN_TASK_INDEX: "0", CONTACT_FIRESTORE_PROJECT: "estrada-engineering-dev",
    CONTACT_NOTIFICATION_ENABLED: "1", CONTACT_RESEND_API_KEY: "re_simulated",
  };
  const id = `notify-dev-${randomUUID()}`;
  assert.throws(() => jobConfig(env), /notification_configuration_unavailable/);
  assert.equal(jobConfig({ ...env, CONTACT_NOTIFICATION_EVENT_ID: id }).eventId, id);
  const batch = { ...env, CONTACT_NOTIFICATION_BATCH: "1" };
  assert.equal(jobConfig(batch).batch, true);
  for (const override of [
    { CONTACT_NOTIFICATION_EVENT_ID: id }, { CONTACT_NOTIFICATION_ENABLED: "0" },
    { APP_ENV: "prd" }, { APP_BUILD_PROFILE: "public" }, { CONTACT_NOTIFICATION_BATCH: "true" },
  ]) assert.throws(() => jobConfig({ ...batch, ...override }), /notification_configuration_unavailable/);
});

test("batch selects one candidate per state, recovers an expired lease and reuses the send payload", async () => {
  const job = fixture();
  const expired = job.add();
  let original;
  const started = Promise.withResolvers();
  const pending = Promise.withResolvers();
  const first = job.manual(expired, args => { original = args; started.resolve(); return pending.promise; });
  try {
    await Promise.race([started.promise, first]);
    const retry = job.add();
    await job.manual(retry, () => ({ kind: "retry", delay: minute, ambiguous: false }));
    job.advance(minute);
    const live = job.add({ ...job.state(expired), leaseUntil: 12 * minute });
    const future = job.add({ ...job.state(retry), retryAt: 12 * minute });
    const newest = job.add();
    const oldest = job.add({ createdAt: 1 });
    const held = job.add({ state: "held", createdAt: 0 });
    const ordinary = job.add({ createdAt: 0 }, { kind: "contact" });
    const prd = job.add({ createdAt: 0 }, { environment: "prd" });
    const sent = [];
    assert.deepEqual(await job.batch(args => {
      sent.push(args);
      return accepted;
    }), ["accepted", "accepted", "accepted"]);
    assert.deepEqual(sent.map(args => args.eventId), [expired, retry, oldest]);
    assert.equal(sent[0].body, original.body);
    assert.equal(job.state(expired).ambiguous, true);
    assert.equal(job.state(retry).attempts, 2);
    assert.deepEqual(job.reads.map(({ order, limit }) => [order, limit]), [
      ["notification.leaseUntil", 5], ["notification.retryAt", 5], ["notification.createdAt", 5],
    ]);
    for (const id of [held, ordinary, prd, live, future, newest]) {
      assert.equal(job.claims.includes(id), false);
      assert.equal(job.writes.includes(id), false);
    }
    assert.equal(job.state(held).state, "held");
  } finally {
    pending.resolve({ kind: "accepted", providerId: "stale" });
  }
  assert.equal(await first, "waiting");
  assert.equal(job.state(expired).providerId, accepted.providerId);
});

test("batch revalidates queued timestamps and rejects a candidate moved to held after selection", async () => {
  const job = fixture();
  const id = job.add({ createdAt: -1 });
  const send = () => assert.fail("ineligible event reached provider");
  assert.deepEqual(await job.batch(send), ["ineligible"]);
  job.state(id).createdAt = 1;
  job.beforeRead(() => { job.state(id).state = "held"; });
  assert.deepEqual(await job.batch(send), ["ineligible"]);
  assert.deepEqual(job.writes, []);
});

test("batch honors a retry delay and sends again with the same event ID and payload", async () => {
  const job = fixture();
  const id = job.add();
  const sent = [];
  const send = args => {
    sent.push([args.eventId, args.body]);
    return sent.length === 1 ? { kind: "retry", delay: 2 * minute, ambiguous: false } : accepted;
  };
  assert.deepEqual(await job.batch(send), ["retry"]);
  job.advance(minute);
  assert.deepEqual(await job.batch(send), []);
  job.advance(minute);
  assert.deepEqual(await job.batch(send), ["accepted"]);
  assert.equal(sent[0][0], id);
  assert.deepEqual(sent[0], sent[1]);
});

test("batch checks remaining time again after the transaction read", async () => {
  const job = fixture();
  job.add();
  job.beforeRead(() => job.advance(45_000));
  assert.deepEqual(await job.batch(() => assert.fail("budget exhausted")), ["budget_exhausted"]);
  assert.deepEqual(job.writes, []);
});

const expiry = data => { assert.ok(data.expiresAt instanceof Timestamp); return data.expiresAt.toMillis(); };

test("accepted and failed events expire exactly 30 days after finishing and are never extended", async () => {
  for (const [result, state] of [[accepted, "accepted"], [{ kind: "failed" }, "failed"]]) {
    const job = fixture(), id = job.add();
    assert.equal(await job.manual(id, () => { job.advance(1234); return result; }), state);
    const stored = structuredClone(job.state(id)), expected = expiry(job.data(id)), writes = job.writes.length;
    assert.equal(stored.finishedAt, 10 * minute + 1234);
    assert.equal(expected, stored.finishedAt + retention);
    for (const delay of [minute, retention]) {
      job.advance(delay);
      const send = () => assert.fail("terminal event resent");
      assert.equal(await job.manual(id, send), "ineligible");
      assert.deepEqual(await job.batch(send), []);
    }
    assert.deepEqual(job.state(id), stored);
    assert.equal(expiry(job.data(id)), expected);
    assert.equal(job.writes.length, writes);
  }
});

test("an event that exhausts its window without ambiguity fails with an expiry", async () => {
  const job = fixture(), id = job.add();
  assert.equal(await job.manual(id, () => ({ kind: "retry", ambiguous: false })), "retry");
  job.advance(60 * minute);
  assert.equal(await job.manual(id, () => assert.fail("expired event sent")), "failed");
  assert.equal(expiry(job.data(id)), 70 * minute + retention);
});

test("pending states never keep an expiry, even one left by an earlier terminal state", async () => {
  const job = fixture(), stale = { expiresAt: Timestamp.fromMillis(1) };
  const retry = job.add({}, stale), review = job.add({}, stale);
  assert.equal(await job.manual(retry, () => {
    assert.equal(job.state(retry).state, "processing");
    assert.equal(job.data(retry).expiresAt, null);
    return { kind: "retry", ambiguous: false };
  }), "retry");
  assert.equal(job.data(retry).expiresAt, null);
  assert.equal(await job.manual(review, () => ({ kind: "review" })), "manual_review");
  assert.equal(job.data(review).expiresAt, null);
  const mismatch = job.add({ ...job.state(retry), payloadHash: "0".repeat(64) }, stale);
  assert.equal(await job.manual(mismatch, () => assert.fail("altered payload sent")), "manual_review");
  assert.equal(job.data(mismatch).expiresAt, null);
});

test("a technical expiry never reaches documents with commercial data", async () => {
  const commercial = Timestamp.fromMillis(99 * retention);
  const job = fixture(), untouched = () => assert.fail("ineligible event reached provider");
  for (const fields of [{ kind: "contact-request-v1", schemaVersion: 2 }, { kind: undefined, schemaVersion: 1 }]) {
    const id = job.add({}, { ...fields, expiresAt: commercial }), before = structuredClone(job.state(id));
    assert.equal(await job.manual(id, untouched), "ineligible");
    assert.equal(job.data(id).expiresAt, commercial); assert.deepEqual(job.state(id), before);
  }
  assert.deepEqual(job.writes, []);
  // Contradictory technical documents are skipped unchanged, with or without an expiry.
  const names = ["schemaVersion", "businessStatus", "reference", "privacy", "idempotency"];
  for (const extra of [{}, { expiresAt: commercial }]) {
    const mixed = fixture(), ids = names.map(name => mixed.add({}, { [name]: "x", ...extra }));
    const before = ids.map(id => structuredClone(mixed.state(id)));
    assert.deepEqual(await mixed.batch(untouched), names.map(() => "ineligible"));
    assert.deepEqual(mixed.logs, ids.map(id => ({ id, kind: "technical", state: "ineligible", reason: "commercial_fields" })));
    for (const id of ids) {
      assert.equal(await mixed.manual(id, untouched), "ineligible");
      assert.equal(mixed.data(id).expiresAt, extra.expiresAt);
    }
    assert.deepEqual(ids.map(id => mixed.state(id)), before);
    assert.deepEqual(mixed.writes, []);
  }
});

test("historical terminal, held and malformed events receive no automatic expiry", async () => {
  const job = fixture(), send = () => assert.fail("ineligible event reached provider");
  const ids = [{ state: "accepted", finishedAt: 1 }, { state: "failed", finishedAt: 1 }, { state: "manual_review" }, { state: "held" }, { state: "other" }, { attempts: 9 }]
    .map(notification => job.add(notification));
  for (const id of ids) {
    assert.equal(await job.manual(id, send), "ineligible");
    assert.equal("expiresAt" in job.data(id), false);
  }
  assert.deepEqual(job.writes, []);
});

test("the job accepts only an explicit commercial switch", () => {
  const env = {
    APP_ENV: "dev", APP_BUILD_PROFILE: "review", NODE_ENV: "production",
    CLOUD_RUN_JOB: "estrada-contact-notifications-dev", CLOUD_RUN_EXECUTION: "test",
    CLOUD_RUN_TASK_COUNT: "1", CLOUD_RUN_TASK_INDEX: "0", CONTACT_FIRESTORE_PROJECT: "estrada-engineering-dev",
    CONTACT_NOTIFICATION_ENABLED: "1", CONTACT_RESEND_API_KEY: "re_simulated", CONTACT_NOTIFICATION_BATCH: "1",
  };
  for (const [value, expected] of [[undefined, false], ["0", false], ["1", true]]) {
    assert.equal(jobConfig({ ...env, CONTACT_COMMERCIAL_NOTIFICATION: value }).commercial, expected);
  }
  for (const value of ["", "true", "1 ", "2"]) {
    assert.throws(() => jobConfig({ ...env, CONTACT_COMMERCIAL_NOTIFICATION: value }), /notification_configuration_unavailable/);
  }
  assert.throws(() => jobConfig({ ...env, CONTACT_COMMERCIAL_NOTIFICATION: "1", FIRESTORE_EMULATOR_HOST: "127.0.0.1:8280" }), /notification_configuration_unavailable/);
  assert.ok(conservativeDedupWindowMs < 24 * 60 * minute);
});

test("with the switch off commercial requests are neither queried, read nor changed", async () => {
  const job = fixture(), request = job.commercial(), before = structuredClone(job.state(request)), technical = job.add();
  assert.deepEqual(await job.batch(() => accepted), ["accepted"]);
  assert.equal(job.state(technical).state, "accepted");
  assert.deepEqual(job.state(request), before);
  assert.equal(job.claims.includes(request), false);
  assert.ok(job.reads.every(({ filters }) => filters.some(([path, , value]) => path === "kind" && value === "contact-notification-technical-v1")));
});

test("commercial queries filter by kind without environment, and v1 or held requests are ignored", async () => {
  const job = fixture();
  const ignored = [job.commercial({ kind: undefined, schemaVersion: 1 }), job.commercial({}, { state: "held" }), job.commercial({ kind: "contact" })];
  const sent = job.commercial(), technical = job.add();
  assert.deepEqual(await job.batch(() => accepted, true), ["accepted", "accepted"]);
  for (const id of [sent, technical]) assert.equal(job.state(id).state, "accepted");
  for (const id of ignored) assert.equal(job.claims.includes(id), false);
  const commercial = job.reads.filter(({ filters }) => filters.some(([, , value]) => value === "contact-request-v1"));
  assert.deepEqual(commercial.map(({ order, limit }) => [order, limit]), [
    ["notification.leaseUntil", 5], ["notification.retryAt", 5], ["notification.createdAt", 5],
  ]);
  assert.ok(commercial.every(({ filters }) => !filters.some(([path]) => path === "environment")));
});

test("invalid documents are skipped unchanged, logged without values and do not block the queue", async () => {
  const job = fixture(), old = { createdAt: 1 };
  const invalid = [
    [job.commercial({ email: "persona@example.com\r\nBcc: otra@example.com" }, old), "invalid_request"],
    [job.commercial({ service: "retired" }, old), "invalid_request"],
    [job.commercial({}, { ...old, unexpected: true }), "invalid_notification"],
    [job.commercial({ schemaVersion: 3 }, old), "not_authorized"],
  ];
  const broken = job.add({ createdAt: -1 }), technical = job.add();
  const before = invalid.map(([id]) => structuredClone(job.state(id))), valid = job.commercial();
  const statuses = await job.batch(() => accepted, true);
  assert.equal(statuses.filter(status => status === "accepted").length, 2);
  for (const id of [valid, technical]) assert.equal(job.state(id).state, "accepted");
  assert.deepEqual(invalid.map(([id]) => job.state(id)), before);
  for (const id of [...invalid.map(([id]) => id), broken]) assert.equal(job.writes.includes(id), false);
  for (const [id, reason] of invalid) assert.deepEqual(job.logs.find(entry => entry.id === id), { id, kind: "commercial", state: "ineligible", reason });
  assert.deepEqual(job.logs.find(entry => entry.id === broken), { id: broken, kind: "technical", state: "ineligible", reason: "invalid_notification" });
});

test("one run claims at most three events", async () => {
  const job = fixture();
  const interrupted = { attempts: 1, firstAttemptAt: 9 * minute, payloadHash: "0".repeat(64), ambiguous: false };
  for (const add of [notification => job.commercial({}, notification), job.add]) {
    add({ ...interrupted, state: "processing", leaseUntil: 1, token: randomUUID() });
    add({ ...interrupted, state: "retry", retryAt: 1 });
    add();
  }
  assert.equal((await job.batch(() => accepted, true)).length, 3);
});

test("a commercial send uses its event ID, changes only the notification and gets no technical expiry", async () => {
  const job = fixture(), id = job.commercial(), { notification: created, ...root } = structuredClone({ ...job.data(id), lastCommercialInteractionAt: null, expiresAt: null });
  const expiresAt = job.data(id).expiresAt, sent = [];
  const send = args => { sent.push([args.eventId, args.body]); return sent.length === 1 ? { kind: "retry", ambiguous: true } : accepted; };
  assert.deepEqual(await job.batch(send, true), ["retry"]);
  assert.equal(job.state(id).createdAt, created.createdAt);
  job.advance(minute);
  // Commercial management between attempts must not alter the payload.
  Object.assign(job.data(id), { businessStatus: "active", updatedAt: 11 * minute });
  assert.deepEqual(await job.batch(send, true), ["accepted"]);
  assert.equal(sent[0][0], `${id}:contact.v1`);
  assert.deepEqual(sent[0], sent[1]);
  const { notification, ...after } = job.data(id);
  assert.equal(after.expiresAt, expiresAt);
  assert.deepEqual({ ...after, lastCommercialInteractionAt: null, expiresAt: null }, { ...root, businessStatus: "active", updatedAt: 11 * minute });
  assert.equal(notification.createdAt, created.createdAt); assert.equal(notification.finishedAt, 11 * minute);
  assert.ok(job.updated.every(([, fields]) => fields.length === 1 && fields[0] === "notification"));
});

test("technical rewrites preserve createdAt too", async () => {
  const job = fixture(), id = job.add({ createdAt: 7 });
  assert.deepEqual(await job.batch(() => { assert.equal(job.state(id).createdAt, 7); return { kind: "retry", ambiguous: false }; }), ["retry"]);
  assert.equal(job.state(id).createdAt, 7);
  job.advance(minute);
  assert.deepEqual(await job.batch(() => accepted), ["accepted"]);
  assert.equal(job.state(id).createdAt, 7);
});

test("spam is suppressed unless an earlier attempt is ambiguous; other statuses are sent", async () => {
  const none = () => assert.fail("spam reached provider");
  const fresh = fixture(), queued = fresh.commercial({ businessStatus: "spam" });
  assert.deepEqual(await fresh.batch(none, true), ["suppressed"]);
  assert.deepEqual(fresh.state(queued), { attempts: 0, eventId: `${queued}:contact.v1`, state: "suppressed", finishedAt: 10 * minute, reason: "spam", createdAt: 10 * minute });
  assert.deepEqual(await fresh.batch(none, true), []);
  for (const [ambiguous, state] of [[false, "suppressed"], [true, "manual_review"]]) {
    const job = fixture(), id = job.commercial();
    assert.deepEqual(await job.batch(() => ({ kind: "retry", ambiguous }), true), ["retry"]);
    job.advance(minute); job.data(id).businessStatus = "spam";
    assert.deepEqual(await job.batch(none, true), [state]);
    assert.equal(job.state(id).attempts, 1); assert.equal(job.state(id).reason, "spam"); assert.equal(job.state(id).finishedAt, 11 * minute);
  }
  // An expired lease means that the previous send may have reached the provider.
  const lost = fixture(), id = lost.commercial({ businessStatus: "spam" }, { state: "processing", attempts: 1, firstAttemptAt: 9 * minute, payloadHash: "0".repeat(64), ambiguous: false, leaseUntil: 10 * minute, token: randomUUID() });
  assert.deepEqual(await lost.batch(none, true), ["manual_review"]);
  assert.equal(lost.state(id).ambiguous, true);
  for (const businessStatus of ["new", "active", "closed"]) {
    const job = fixture(); job.commercial({ businessStatus });
    assert.deepEqual(await job.batch(() => accepted, true), ["accepted"]);
  }
});

test("a spam classification during the send does not cancel it", async () => {
  const job = fixture(), id = job.commercial();
  assert.deepEqual(await job.batch(() => { job.data(id).businessStatus = "spam"; return accepted; }, true), ["accepted"]);
  assert.equal(job.state(id).providerId, accepted.providerId); assert.equal(job.data(id).businessStatus, "spam");
});

test("a payload that differs from the first attempt requires review instead of a send", async () => {
  const job = fixture(), id = job.commercial();
  assert.deepEqual(await job.batch(() => ({ kind: "retry", ambiguous: false }), true), ["retry"]);
  job.advance(minute); job.data(id).description = "Otra descripción ficticia y distinta.";
  assert.deepEqual(await job.batch(() => assert.fail("altered payload sent"), true), ["manual_review"]);
});

test("logs contain only opaque IDs and enumerated values", async () => {
  const secret = "detalle-del-proveedor";
  for (const [respond, state, error] of [
    [() => ({ kind: "accepted", providerId: secret }), "accepted", undefined],
    [() => ({ kind: "failed" }), "failed", "provider_rejected"],
    [() => ({ kind: "review" }), "manual_review", "provider_conflict"],
    [() => ({ kind: "retry", ambiguous: true }), "retry", "provider_unavailable"],
    [() => ({ kind: "retry", ambiguous: false }), "retry", "provider_rate_limited"],
    [() => { throw new Error(secret); }, "retry", "send_interrupted"],
  ]) {
    const job = fixture(), id = job.commercial();
    await job.batch(respond, true);
    assert.deepEqual(job.logs, [{ id, kind: "commercial", state, ...(error ? { error } : {}) }]);
    for (const value of [secret, ...Object.values(request)]) assert.ok(!JSON.stringify(job.logs).includes(value));
  }
});

test("the first attempt anchors the delivery history, which later attempts and cycles keep", async () => {
  const job = fixture(), id = job.commercial();
  assert.deepEqual(await job.batch(() => ({ kind: "retry", ambiguous: false }), true), ["retry"]);
  assert.equal(job.state(id).dedupAnchorAt, 10 * minute); assert.equal(job.state(id).everAmbiguous, false);
  job.advance(minute);
  assert.deepEqual(await job.batch(() => ({ kind: "retry", ambiguous: true }), true), ["retry"]);
  assert.equal(job.state(id).dedupAnchorAt, 10 * minute); assert.equal(job.state(id).everAmbiguous, true);
  // Same map that a requeue writes: a new cycle with the previous history.
  const { eventId, createdAt, dedupAnchorAt, payloadHash } = job.state(id);
  job.data(id).notification = { eventId, createdAt, dedupAnchorAt, payloadHash, everAmbiguous: true, requeueCount: 1, state: "queued", attempts: 0 };
  job.advance(90 * minute);
  assert.deepEqual(await job.batch(() => {
    const current = job.state(id);
    assert.deepEqual([current.attempts, current.firstAttemptAt, current.ambiguous], [1, 101 * minute, false]);
    return { kind: "failed" };
  }, true), ["failed"]);
  const { dedupAnchorAt: anchor, everAmbiguous, requeueCount, payloadHash: hash, createdAt: created } = job.state(id);
  assert.deepEqual([anchor, everAmbiguous, requeueCount, hash, created], [10 * minute, true, 1, payloadHash, createdAt]);
});

test("a lost lease and a provider conflict count as unconfirmed; technical events gain no history", async () => {
  const cycle = { attempts: 1, firstAttemptAt: 9 * minute, payloadHash: "0".repeat(64), ambiguous: false };
  const lost = fixture(), id = lost.commercial({}, { ...cycle, state: "processing", leaseUntil: 1, token: randomUUID() });
  assert.deepEqual(await lost.batch(() => assert.fail("altered payload sent"), true), ["manual_review"]);
  // A document without an anchor falls back to the first attempt of its only cycle.
  assert.equal(lost.state(id).dedupAnchorAt, 9 * minute); assert.equal(lost.state(id).everAmbiguous, true);
  const conflict = fixture(), other = conflict.commercial(), technical = conflict.add();
  assert.deepEqual(await conflict.batch(() => ({ kind: "review" }), true), ["manual_review", "manual_review"]);
  assert.equal(conflict.state(other).ambiguous, false); assert.equal(conflict.state(other).everAmbiguous, true);
  for (const field of ["dedupAnchorAt", "everAmbiguous", "requeueCount"]) assert.equal(field in conflict.state(technical), false);
});

test("spam in a requeued event considers the attempts of every cycle and keeps its history", async () => {
  for (const [everAmbiguous, state] of [[false, "suppressed"], [true, "manual_review"]]) {
    const history = { dedupAnchorAt: 1, everAmbiguous, requeueCount: 2, payloadHash: "0".repeat(64) };
    const job = fixture(), id = job.commercial({ businessStatus: "spam" }, history);
    assert.deepEqual(await job.batch(() => assert.fail("spam reached provider"), true), [state]);
    for (const [field, value] of Object.entries(history)) assert.equal(job.state(id)[field], value, field);
  }
});

const requeued = { dedupAnchorAt: 10 * minute, everAmbiguous: true, requeueCount: 1, duplicateRiskAccepted: false };
const expired = (job, id) => {
  assert.equal(job.state(id).reason, "dedup_window_expired"); assert.equal(job.state(id).everAmbiguous, true);
  assert.deepEqual(job.logs.at(-1), { id, kind: "commercial", state: "manual_review", error: "dedup_window_expired" });
};

test("a queued cycle is not sent from the exact limit of the window unless the risk was accepted", async () => {
  const none = () => assert.fail("expired event reached provider");
  const before = fixture(); before.advance(conservativeDedupWindowMs - 1); before.commercial({}, requeued);
  assert.deepEqual(await before.batch(() => accepted, true), ["accepted"]);
  for (const changes of [{}, { dedupAnchorAt: undefined }, { duplicateRiskAccepted: undefined }]) {
    const job = fixture(); job.advance(conservativeDedupWindowMs);
    const notification = Object.fromEntries(Object.entries({ ...requeued, ...changes }).filter(([, value]) => value !== undefined));
    const id = job.commercial({}, notification);
    assert.deepEqual(await job.batch(none, true), ["manual_review"]);
    expired(job, id); assert.equal(job.state(id).attempts, 0);
    for (const [field, value] of Object.entries(notification)) assert.equal(job.state(id)[field], value, field);
  }
  const job = fixture(); job.advance(conservativeDedupWindowMs);
  const id = job.commercial({}, { ...requeued, duplicateRiskAccepted: true });
  assert.deepEqual(await job.batch(() => { assert.equal(job.state(id).duplicateRiskAccepted, true); return accepted; }, true), ["accepted"]);
  assert.equal(job.state(id).duplicateRiskAccepted, true);
});

test("a retry that crosses the window is stopped, or sent with an accepted risk", async () => {
  for (const [duplicateRiskAccepted, state] of [[false, "manual_review"], [true, "accepted"]]) {
    const job = fixture(); job.advance(conservativeDedupWindowMs - minute);
    const id = job.commercial({}, { ...requeued, duplicateRiskAccepted });
    assert.deepEqual(await job.batch(() => ({ kind: "retry", ambiguous: false }), true), ["retry"]);
    job.advance(minute);
    let sent = 0;
    assert.deepEqual(await job.batch(() => { sent++; return accepted; }, true), [state]);
    assert.equal(sent, duplicateRiskAccepted ? 1 : 0);
    assert.equal(job.state(id).duplicateRiskAccepted, duplicateRiskAccepted);
    if (!duplicateRiskAccepted) expired(job, id);
  }
});

test("an expired lease found after the window requires review, even in the first cycle", async () => {
  const job = fixture();
  const id = job.commercial({}, { state: "processing", attempts: 1, firstAttemptAt: 10 * minute, dedupAnchorAt: 10 * minute, everAmbiguous: false, payloadHash: "0".repeat(64), ambiguous: false, leaseUntil: 11 * minute, token: randomUUID() });
  job.advance(conservativeDedupWindowMs);
  assert.deepEqual(await job.batch(() => assert.fail("expired event reached provider"), true), ["manual_review"]);
  expired(job, id); assert.equal(job.state(id).attempts, 1);
});

test("without an ambiguous attempt the window never prevents a send", async () => {
  const job = fixture(); job.advance(400 * conservativeDedupWindowMs);
  const id = job.commercial({}, { ...requeued, everAmbiguous: false });
  assert.deepEqual(await job.batch(() => ({ kind: "retry", ambiguous: false }), true), ["retry"]);
  job.advance(minute);
  assert.deepEqual(await job.batch(() => accepted, true), ["accepted"]);
  assert.equal(job.state(id).everAmbiguous, false);
  // An event that waited in the queue before its first attempt has no history.
  const late = fixture(); late.commercial(); late.advance(2 * conservativeDedupWindowMs);
  assert.deepEqual(await late.batch(() => accepted, true), ["accepted"]);
});
