import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { Timestamp } from "@google-cloud/firestore";
import {
  jobConfig,
  processContactNotification,
  processContactNotificationBatch,
} from "../scripts/contact-notification-job.mjs";

const minute = 60_000;

function fixture() {
  const documents = new Map();
  const reads = [];
  const claims = [];
  const writes = [];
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
        Object.assign(documents.get(id), data);
      },
    }),
  };
  const clock = () => now;
  return {
    reads, claims, writes,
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
    batch: send => processContactNotificationBatch({ db, clock, send, elapsedClock: () => elapsed }),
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
      ["notification.leaseUntil", 1], ["notification.retryAt", 1], ["notification.createdAt", 1],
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

const retention = 30 * 24 * 60 * minute;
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
  // Contradictory documents keep their previous processing but not a deletion date.
  for (const name of ["schemaVersion", "businessStatus", "reference", "privacy", "idempotency"]) {
    const kept = job.add({}, { [name]: "x", expiresAt: commercial }), none = job.add({}, { [name]: "x" });
    for (const id of [kept, none]) assert.equal(await job.manual(id, () => accepted), "accepted");
    assert.equal(job.data(kept).expiresAt, commercial);
    assert.equal("expiresAt" in job.data(none), false);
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
