import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { loadServer } from "../scripts/contact-admin.mjs";
import { commercialEmail, parseCommercialRequest, recipient, sender, serviceLabels } from "../scripts/contact-notification-email.mjs";

const id = "0123456789abcdef".repeat(4);
const stored = {
  reference: id, createdAt: Date.parse("2026-09-01T03:04:05.678Z"), businessStatus: "new",
  name: "Persona ficticia", email: "persona@example.com", company: "Ejemplo", service: "ai-automation",
  description: "Necesitamos una prueba ficticia.\nSegunda línea.",
};
const email = (changes = {}, environment = "dev") => JSON.parse(commercialEmail(parseCommercialRequest(id, { ...stored, ...changes }), environment));
const rejected = changes => assert.equal(parseCommercialRequest(id, { ...stored, ...changes }), null, JSON.stringify(changes).slice(0, 80));

test("the payload has exactly the approved fields and text", () => {
  assert.deepEqual(email(), {
    from: sender, to: [recipient], reply_to: "persona@example.com",
    subject: "[DEV] Nueva solicitud comercial · AI & Automation · ref 01234567",
    text: [
      `Referencia: ${id}`,
      "Fecha de recepción: 2026-08-31 21:04:05 (America/Costa_Rica) / 2026-09-01 03:04:05 (UTC)",
      "Servicio: AI & Automation", "Nombre: Persona ficticia", "Empresa: Ejemplo", "Correo: persona@example.com",
      "", "Descripción:", "Necesitamos una prueba ficticia.", "Segunda línea.",
    ].join("\n"),
  });
});

test("the payload depends only on the fields it shows", () => {
  const build = data => commercialEmail(parseCommercialRequest(id, data), "dev");
  assert.equal(build({ ...stored, businessStatus: "active", updatedAt: 1, adminOperations: [{}] }), build(stored));
  assert.equal(build(Object.fromEntries(Object.entries(stored).reverse())), build(stored));
});

test("the subject never contains client data and depends on the environment", () => {
  const { subject } = email();
  for (const field of ["name", "email", "company", "description"]) assert.ok(!subject.includes(stored[field]));
  // Called directly: the email() helper would replace an absent environment with "dev".
  const request = parseCommercialRequest(id, stored);
  assert.throws(() => commercialEmail(request), /unsupported_environment/);
  for (const environment of [undefined, null, "", "local", "prd", "DEV", "dev ", "unknown", "toString"]) {
    assert.throws(() => commercialEmail(request, environment), /unsupported_environment/, String(environment));
  }
});

test("an absent company has no line", () => {
  for (const company of ["", "\u0000\t"]) assert.ok(!email({ company }).text.includes("Empresa:"));
  rejected({ company: undefined });
});

test("header injection and malformed addresses are rejected, never repaired", () => {
  for (const address of [
    "persona@example.com\r\nBcc: otra@example.com", "persona@example.com\n", "persona@example.com\r", "per\u0000sona@example.com",
    "persona@example.com\u0085", " persona@example.com", "Persona <persona@example.com>", "a@example.com,b@example.com", "incorrecto", "", null,
    ["persona@example.com"], `${"a".repeat(250)}@example.com`,
  ]) rejected({ email: address });
});

test("line breaks are normalized and other control characters removed", () => {
  const { text, subject } = email({ name: "Ana\r\nCorreo: falso@example.com", company: "Uno\tDos\u001b", description: "uno\r\ndos\rtres\u2028cuatro\u0000\u0007\u007f\tcinco" });
  assert.ok(text.includes("\nNombre: Ana Correo: falso@example.com\nEmpresa: Uno Dos\nCorreo: persona@example.com\n"));
  assert.ok(text.endsWith("Descripción:\nuno\ndos\ntres\ncuatro\tcinco"));
  assert.ok(!/[^\P{Cc}\n\t]/u.test(text) && !/\p{Cc}/u.test(subject));
});

test("unusable or oversized fields are rejected", () => {
  for (const changes of [
    { reference: "f".repeat(64) }, { reference: undefined }, { createdAt: "2026" }, { createdAt: -1 }, { createdAt: 9e15 },
    { businessStatus: "other" }, { service: "unknown" }, { service: "toString" }, { name: "" }, { description: "" },
    { name: "a".repeat(121) }, { company: "a".repeat(161) }, { description: "a".repeat(4001) },
  ]) rejected(changes);
  assert.equal(parseCommercialRequest(id, undefined), null);
});

test("labels and field rules stay aligned with the contact form", () => {
  const { contactServiceOptions } = loadServer("src/lib/contact/navigation.ts");
  const { contactSchema, CONTACT_LIMITS } = loadServer("src/lib/contact/schema.ts");
  const { services } = loadServer("src/content/services.ts");
  // The form shows Spanish names; this internal email keeps the English ones on purpose.
  // Arrays from the loader come from another realm, so they are copied before comparing.
  assert.deepEqual(Object.keys(serviceLabels).sort(), [...contactServiceOptions.map(option => option.value)].sort());
  assert.deepEqual(serviceLabels, {
    ...Object.fromEntries(services.filter(service => service.published).map(service => [service.slug, service.name])),
    orientation: "Necesito orientación / No estoy seguro",
  });
  const limits = { name: CONTACT_LIMITS.name, company: CONTACT_LIMITS.company, description: CONTACT_LIMITS.descriptionMax };
  for (const [field, max] of Object.entries(limits)) for (const size of [max, max + 1]) {
    const { name, email, company, service, description } = { ...stored, [field]: "𠮷".repeat(size) };
    const accepted = contactSchema.safeParse({ name, email, company, service, description, consent: true }).success;
    assert.equal(parseCommercialRequest(id, { ...stored, [field]: "𠮷".repeat(size) }) !== null, accepted, `${field} ${size}`);
  }
});

test("the Job image and its build context include the shared modules and no administration", () => {
  for (const file of ["containers/contact-notification/Dockerfile", "containers/contact-notification/.dockerignore", "scripts/prepare-contact-notification-context.mjs"]) {
    for (const emailModule of ["contact-notification-email.mjs", "contact-notification-event.mjs"]) assert.ok(fs.readFileSync(file, "utf8").includes(emailModule), file);
    assert.ok(!fs.readFileSync(file, "utf8").includes("admin"), file);
  }
});
