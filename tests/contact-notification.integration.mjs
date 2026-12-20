import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, test } from "node:test";
import { Firestore, Timestamp } from "@google-cloud/firestore";
import { jobConfig, processContactNotification, resendSender } from "../scripts/contact-notification-job.mjs";

const host = process.env.FIRESTORE_EMULATOR_HOST;
if (host !== "127.0.0.1:8280") throw new Error("Loopback Firestore Emulator required");
const db = new Firestore({ projectId: "demo-estrada-contact", host: "127.0.0.1", port: 8280, ssl: false });
after(() => db.terminate());

const minute = 60_000;
async function fixture(notification = {}, fields = {}) {
  const eventId = `notify-dev-${randomUUID()}`;
  const ref = db.collection("contactRequests").doc(eventId);
  await ref.create({
    kind: "contact-notification-technical-v1",
    environment: "dev",
    ...fields,
    notification: { eventId, state: "queued", attempts: 0, ...notification },
  });
  let time = Date.now();
  return {
    eventId,
    ref,
    state: async () => (await ref.get()).get("notification"),
    advance: duration => { time += duration; },
    run: send => processContactNotification({ db, eventId, send, clock: () => time }),
  };
}

test("job configuration requires explicit DEV authorization and rejects alternate credentials", () => {
  const eventId = `notify-dev-${randomUUID()}`;
  const env = {
    APP_ENV: "dev", APP_BUILD_PROFILE: "review", NODE_ENV: "production",
    CLOUD_RUN_JOB: "estrada-contact-notifications-dev", CLOUD_RUN_EXECUTION: "test",
    CLOUD_RUN_TASK_COUNT: "1", CLOUD_RUN_TASK_INDEX: "0", CONTACT_FIRESTORE_PROJECT: "estrada-engineering-dev",
    CONTACT_NOTIFICATION_ENABLED: "1", CONTACT_NOTIFICATION_EVENT_ID: eventId,
    CONTACT_RESEND_API_KEY: "re_simulated",
  };
  assert.equal(jobConfig(env).eventId, eventId);
  for (const override of [
    { APP_ENV: "prd" }, { APP_BUILD_PROFILE: "public" }, { K_SERVICE: "service" },
    { CLOUD_RUN_TASK_COUNT: "2" }, { CONTACT_NOTIFICATION_EVENT_ID: "../other" },
    { CONTACT_NOTIFICATION_ENABLED: undefined }, { CONTACT_RESEND_API_KEY: undefined },
    { FIRESTORE_EMULATOR_HOST: host }, { GOOGLE_APPLICATION_CREDENTIALS: "local.json" },
  ]) assert.throws(() => jobConfig({ ...env, ...override }), /notification_configuration_unavailable/);
});

test("held entries and ordinary contact documents are ineligible", async () => {
  const send = () => assert.fail("ineligible event reached provider");
  const held = await fixture({ state: "held" }, { privacy: { mode: "test" } });
  const ordinary = await fixture({}, { kind: "contact" });
  assert.equal(await held.run(send), "ineligible");
  assert.equal(await ordinary.run(send), "ineligible");
  assert.equal((await held.state()).state, "held");
  assert.equal((await ordinary.state()).attempts, 0);
});

test("a live lease excludes a concurrent job and the message contains only technical data", async () => {
  const item = await fixture({}, { name: "ficticio", email: "ficticio@example.com" });
  const started = Promise.withResolvers();
  const reply = Promise.withResolvers();
  const first = item.run(args => { started.resolve(args); return reply.promise; });
  const { body, eventId } = await Promise.race([started.promise, first]);
  try {
    assert.equal(await item.run(() => assert.fail("duplicate claim")), "waiting");
    assert.equal(eventId, item.eventId);
    assert.deepEqual(JSON.parse(body), {
      from: "notifications@notify.estradatechsolutions.com",
      to: ["rafael.estrada@estradatechsolutions.com"],
      subject: "[DEV] Prueba técnica de notificaciones",
      text: `Prueba técnica del formulario de contacto. Referencia: ${eventId}`,
    });
  } finally {
    reply.resolve({ kind: "accepted", providerId: "simulated-id" });
  }
  assert.equal(await first, "accepted");
  assert.equal((await item.state()).providerId, "simulated-id");
  assert.equal(await item.run(() => assert.fail("terminal event resent")), "ineligible");
});

test("an expired lease is recovered with the identical payload and rejects stale completion", async () => {
  const item = await fixture();
  const started = Promise.withResolvers();
  const reply = Promise.withResolvers();
  const first = item.run(args => { started.resolve(args); return reply.promise; });
  const original = await Promise.race([started.promise, first]);
  try {
    item.advance(minute);
    assert.equal(await item.run(args => {
      assert.equal(args.eventId, original.eventId);
      assert.equal(args.body, original.body);
      return { kind: "accepted", providerId: "recovered-id" };
    }), "accepted");
  } finally {
    reply.resolve({ kind: "accepted", providerId: "stale-id" });
  }
  assert.equal(await first, "waiting");
  assert.equal((await item.state()).providerId, "recovered-id");
});

test("ambiguous sends exhaust the attempt or time budget and require manual review", async () => {
  const item = await fixture();
  const sent = [];
  const timeout = args => { sent.push([args.eventId, args.body]); throw new Error("simulated timeout"); };
  for (const delay of [1, 2, 4]) {
    assert.equal(await item.run(timeout), "retry");
    assert.equal(await item.run(() => assert.fail("retried early")), "waiting");
    item.advance(delay * minute);
  }
  assert.equal(await item.run(timeout), "manual_review");
  assert.equal((await item.state()).attempts, 4);
  assert.equal(sent.length, 4);
  assert.equal(new Set(sent.map(pair => JSON.stringify(pair))).size, 1);
  const expired = await fixture();
  assert.equal(await expired.run(timeout), "retry");
  expired.advance(60 * minute);
  assert.equal(await expired.run(() => assert.fail("expired event sent")), "manual_review");
});

test("the Resend adapter classifies simulated responses without a network request", async () => {
  const send = response => resendSender("re_simulated", async (url, options) => {
    assert.equal(url, "https://api.resend.com/emails");
    assert.equal(options.redirect, "error");
    assert.equal(options.headers["Idempotency-Key"], "technical-id");
    assert.equal(options.body, "{}");
    return response;
  })({ eventId: "technical-id", body: "{}", timeout: 10_000, now: Date.now() });
  assert.deepEqual(await send(Response.json({ id: "fake-id" })), { kind: "accepted", providerId: "fake-id" });
  assert.deepEqual(await send(new Response(null, { status: 429, headers: { "Retry-After": "120" } })), { kind: "retry", ambiguous: false, delay: 120_000 });
  assert.deepEqual(await send(Response.json({ name: "concurrent_idempotent_requests" }, { status: 409 })), { kind: "retry", ambiguous: true });
  assert.deepEqual(await send(Response.json({ name: "invalid_idempotent_request" }, { status: 409 })), { kind: "review" });
  assert.deepEqual(await send(new Response(null, { status: 403 })), { kind: "failed" });
});

test("terminal events store a native expiry once; pending and commercial documents do not", async () => {
  const item = await fixture();
  const data = async ref => (await ref.get()).data();
  assert.equal(await item.run(async () => {
    assert.equal((await data(item.ref)).expiresAt, null);
    return { kind: "retry", ambiguous: false };
  }), "retry");
  assert.equal((await data(item.ref)).expiresAt, null);
  item.advance(minute);
  assert.equal(await item.run(() => ({ kind: "accepted", providerId: "simulated-id" })), "accepted");
  const stored = await data(item.ref);
  assert.ok(stored.expiresAt instanceof Timestamp);
  assert.equal(stored.expiresAt.toMillis(), stored.notification.finishedAt + 30 * 24 * 60 * minute);
  item.advance(60 * minute);
  assert.equal(await item.run(() => assert.fail("terminal event resent")), "ineligible");
  assert.deepEqual(await data(item.ref), stored);

  const expiresAt = Timestamp.fromMillis(Date.now());
  const commercial = await fixture({}, { kind: "contact-request-v1", schemaVersion: 2, expiresAt });
  const before = await data(commercial.ref);
  assert.equal(await commercial.run(() => assert.fail("commercial document processed")), "ineligible");
  assert.deepEqual(await data(commercial.ref), before);
});

test("concurrent jobs finish an event once with a single expiry", async () => {
  const item = await fixture();
  let sent = 0;
  const send = () => { sent++; return { kind: "failed" }; };
  const results = await Promise.all([item.run(send), item.run(send), item.run(send)]);
  assert.equal(sent, 1);
  assert.equal(results.filter(state => state === "failed").length, 1);
  const { notification, expiresAt } = (await item.ref.get()).data();
  assert.equal(expiresAt.toMillis(), notification.finishedAt + 30 * 24 * 60 * minute);
});
