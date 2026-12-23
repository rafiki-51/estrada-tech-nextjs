import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { resolveConfig } from "../scripts/app-config.mjs";
import { serviceLabels } from "../scripts/contact-notification-email.mjs";
import { localReview, localPublic, production } from "./config-fixtures.mjs";

const nodeRequire = createRequire(import.meta.url);

function sourceLoader({ env = localReview, react = React, query = "", browser = {} } = {}) {
  const cache = new Map();
  function load(filename) {
    if (cache.has(filename)) return cache.get(filename).exports;
    const record = { exports: {} };
    cache.set(filename, record);
    const source = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX },
    }).outputText;
    function requireSource(name) {
      if (name === "server-only") return {};
      if (name === "@/lib/app-config") return { appConfig: resolveConfig(env) };
      if (name === "react") return react;
      if (name === "next/link") return function LinkStub({ children, ...props }) { return React.createElement("a", props, children); };
      if (name === "next/navigation") return { useSearchParams: () => new URLSearchParams(query) };
      if (name.endsWith(".css")) { const styles = new Proxy({}, { get: (_, key) => key === "__esModule" ? false : key === "default" ? styles : String(key) }); return styles; }
      if (!name.startsWith("@/") && !name.startsWith(".")) return nodeRequire(name);
      const base = name.startsWith("@/") ? path.resolve("src", name.slice(2)) : path.resolve(path.dirname(filename), name);
      const target = [base, `${base}.ts`, `${base}.tsx`].find(candidate => fs.existsSync(candidate) && fs.statSync(candidate).isFile());
      assert.ok(target, `Missing source module: ${name}`);
      return load(target);
    }
    const forbidden = () => { throw new Error("Unexpected transmission, persistence or logging"); };
    vm.runInNewContext(source, {
      module: record, exports: record.exports, require: requireSource, process: { env }, URLSearchParams, URL,
      fetch: forbidden, XMLHttpRequest: forbidden, WebSocket: forbidden,
      localStorage: { setItem: forbidden }, sessionStorage: { setItem: forbidden },
      console: { log: forbidden, info: forbidden, warn: forbidden, error: forbidden },
      ...browser,
    });
    return record.exports;
  }
  return relative => load(path.resolve(relative));
}

const valid = {
  name: "María José 李", email: "persona@example.com", company: "Organización de ejemplo",
  service: "software-engineering", description: "Necesitamos organizar las solicitudes de nuestro equipo.", consent: true,
};
const load = sourceLoader();
const { contactSchema, PRIVACY_NOTICE, privacyVersionSchema } = load("src/lib/contact/schema.ts");
const { parseContactContext, contactHref, contactServiceOptions } = load("src/lib/contact/navigation.ts");

test("contact schema accepts Unicode and every authorized service, including orientation", () => {
  assert.equal(contactServiceOptions.length, 7);
  assert.equal(contactServiceOptions.map(option => option.label).join("|"),
    "Desarrollo de software|Soluciones cloud|IA y automatización|Ciberseguridad|Transformación digital|Consultoría tecnológica|Necesito orientación / No estoy seguro");
  // The value sent and validated stays the slug; only the visible label is Spanish.
  assert.equal(contactServiceOptions.map(option => option.value).join("|"),
    "software-engineering|cloud-solutions|ai-automation|cybersecurity|digital-transformation|technology-consulting|orientation");
  for (const option of contactServiceOptions) assert.ok(contactSchema.safeParse({ ...valid, service: option.value }).success);
  assert.ok(contactSchema.safeParse({ ...valid, company: "" }).success);
  assert.equal(contactSchema.parse({ ...valid, name: "  María 李  " }).name, "María 李");
});

test("the internal notification labels are keyed exactly by the service slugs plus orientation", () => {
  const { services } = load("src/content/services.ts");
  // Arrays built inside the vm have another Array prototype: copy them into this realm before comparing.
  const expected = [...services.filter(service => service.published).map(service => service.slug), "orientation"].sort();
  assert.deepEqual([...Object.keys(serviceLabels)].sort(), [...expected]);
  assert.deepEqual([...Object.keys(serviceLabels)].sort(), [...contactServiceOptions.map(option => option.value)].sort());
});

test("contact schema enforces required fields and exact Unicode length boundaries", () => {
  for (const field of ["name", "email", "service", "description"]) assert.equal(contactSchema.safeParse({ ...valid, [field]: "" }).success, false);
  for (const [field, max] of [["name", 120], ["company", 160], ["description", 4000]]) {
    assert.ok(contactSchema.safeParse({ ...valid, [field]: "𠮷".repeat(max) }).success);
    assert.equal(contactSchema.safeParse({ ...valid, [field]: "𠮷".repeat(max + 1) }).success, false);
  }
  assert.ok(contactSchema.safeParse({ ...valid, description: "á".repeat(20) }).success);
  assert.equal(contactSchema.safeParse({ ...valid, description: "á".repeat(19) }).success, false);
  for (const email of ["incorrecto", "a@", "a@example.com\r\nBcc:other@example.com", `${"a".repeat(250)}@example.com`]) {
    assert.equal(contactSchema.safeParse({ ...valid, email }).success, false);
  }
  const email254 = `${"a".repeat(64)}@${"b".repeat(63)}.${"c".repeat(63)}.${"d".repeat(57)}.com`;
  assert.equal(email254.length, 254);
  assert.ok(contactSchema.safeParse({ ...valid, email: email254 }).success);
  assert.equal(contactSchema.safeParse({ ...valid, email: `x${email254}` }).success, false);
  assert.equal(contactSchema.safeParse({ ...valid, consent: false }).success, false);
  assert.equal(contactSchema.safeParse({ ...valid, service: "unknown" }).success, false);
  assert.equal(contactSchema.safeParse({ ...valid, unapproved: "data" }).success, false);
});

test("navigation accepts only unique allowlisted context and never includes project or personal data", () => {
  const parsed = parseContactContext(new URLSearchParams("service=cloud-solutions&source=service&email=discard&project=rafapet"));
  assert.equal(JSON.stringify(parsed), JSON.stringify({ service: "cloud-solutions", source: "service" }));
  for (const query of ["", "service=unknown", "service=orientation&service=orientation", "service=cloud-solutions&service=software-engineering"]) {
    assert.equal(parseContactContext(new URLSearchParams(query)).service, undefined);
  }
  for (const query of ["source=unknown", "source=service&source=service"]) {
    assert.equal(parseContactContext(new URLSearchParams(query)).source, undefined);
  }
  assert.equal(contactHref(parsed), "/contact?service=cloud-solutions&source=service");
  assert.equal(contactHref({ source: "portfolio" }), "/contact?source=portfolio");
  assert.equal(contactHref({ service: "unknown" }), "/contact");
});

test("contact review is independent and unavailable in production or Vercel previews", async () => {
  for (const env of [
    localPublic, production,
    { NODE_ENV: "production", VERCEL: "1", VERCEL_ENV: "preview", VERCEL_URL: "preview.example.com" },
    { NODE_ENV: "production", VERCEL: "1", VERCEL_ENV: "production" },
  ]) {
    const loadEnv = sourceLoader({ env });
    assert.equal(loadEnv("src/lib/contact/availability.ts").isContactReviewAvailable(), false);
    const page = loadEnv("src/app/contact/page.tsx");
    const html = renderToStaticMarkup(await page.default());
    assert.ok(!html.includes('role="form"'));
    assert.ok(!html.includes('id="contact-consent"'));
    assert.ok(!html.includes("Validar campos"));
    assert.ok(html.includes("mailto:rafael.estrada@estradatechsolutions.com"));
    assert.ok(html.includes("linkedin.com/in/"));
    assert.equal(page.metadata.alternates?.canonical, resolveConfig(env).indexable ? "https://estradatechsolutions.com/contact" : undefined);
    assert.ok(page.metadata.openGraph && page.metadata.twitter);
  }
  assert.equal(load("src/lib/contact/availability.ts").isContactReviewAvailable(), true);
});

test("SSR review has no native submission mechanism, even before hydration or without JavaScript", () => {
  const { ContactForm } = load("src/components/contact/ContactForm.tsx");
  const html = renderToStaticMarkup(React.createElement(ContactForm, { context: {} }));
  assert.ok(html.includes('role="form"'));
  assert.ok(!/<form\b/i.test(html));
  assert.ok(!/\b(?:action|formaction|formmethod)=/i.test(html));
  assert.ok(!/<(?:input|select|textarea)\b[^>]*\b(?:name|form)=/i.test(html));
  assert.ok(!/<button\b[^>]*type="submit"/i.test(html));
  assert.ok(html.includes('type="button"'));
  assert.ok(!/<input\b[^>]*type="checkbox"[^>]*checked/i.test(html));
  assert.ok(html.includes('<option value="" selected="">'));
  assert.ok(html.includes("datos ficticios"));
  assert.ok(html.includes("no envían datos"));
  assert.ok(!/revisión local|emulador/i.test(html));
});

test("the form lists the services by their Spanish names, with the slug as the option value", () => {
  const { ContactForm } = load("src/components/contact/ContactForm.tsx");
  const { services } = load("src/content/services.ts");
  const html = renderToStaticMarkup(React.createElement(ContactForm, { context: {} })).replace(/&amp;/g, "&");
  for (const service of services) {
    assert.ok(html.includes(`<option value="${service.slug}">${service.spanishName}</option>`), service.slug);
    assert.ok(!html.includes(service.name), `English name "${service.name}" is visible in the form`);
  }
});

test("consent notice shows its version and a safe policy link outside the checkbox label", () => {
  const { ContactForm } = load("src/components/contact/ContactForm.tsx");
  const html = renderToStaticMarkup(React.createElement(ContactForm, { context: {} }));
  assert.equal(PRIVACY_NOTICE.version, "review-v5");
  for (const text of Object.values(PRIVACY_NOTICE)) assert.ok(html.includes(text), text);
  const link = /<a\b[^>]*href="\/privacy"[^>]*>([^<]*)<\/a>/.exec(html.replaceAll("<!-- -->", ""));
  assert.ok(link[0].includes('target="_blank"') && link[0].includes('rel="noopener noreferrer"'));
  assert.ok(link[1].includes("se abre en otra pestaña"));
  for (const [label] of html.matchAll(/<label\b.*?<\/label>/gs)) assert.ok(!label.includes("<a"));
  const checkbox = /<input\b[^>]*type="checkbox"[^>]*>/.exec(html)[0];
  assert.ok(checkbox.includes("required") && !/\schecked/.test(checkbox));
});

test("privacy version format is bounded but recognizes earlier review versions", () => {
  for (const version of ["review-v1", "review-v2", "review-v3", "review-v4", "review-v5"]) assert.ok(privacyVersionSchema.safeParse(version).success);
  for (const version of [undefined, null, 2, "", "review-v0", "review-v2\n", " review-v2", "review-v99999", "commercial-v1", "REVIEW-V2", ["review-v2"]]) {
    assert.equal(privacyVersionSchema.safeParse(version).success, false, String(version));
  }
});

// Unit-level hook harness: exercises the real handlers without browser automation.
function formHarness(context = {}, browser = {}) {
  const slots = [], effects = [];
  let cursor = 0;
  const hooks = {
    useState(initial) {
      const index = cursor++;
      if (!(index in slots)) slots[index] = typeof initial === "function" ? initial() : initial;
      return [slots[index], value => { slots[index] = typeof value === "function" ? value(slots[index]) : value; }];
    },
    useRef(initial) { const index = cursor++; return slots[index] ??= { current: initial ?? { focus() {} } }; },
    useEffect(effect) { effects.push(effect); },
  };
  const { ContactForm } = sourceLoader({ react: hooks, browser })("src/components/contact/ContactForm.tsx");
  function render(nextContext = context) {
    cursor = 0;
    const tree = ContactForm({ context: nextContext });
    for (const effect of effects.splice(0)) effect();
    return tree;
  }
  return { render };
}
function elements(tree, predicate) {
  if (!tree || typeof tree !== "object") return [];
  if (Array.isArray(tree)) return tree.flatMap(item => elements(item, predicate));
  return [...(predicate(tree) ? [tree] : []), ...elements(tree.props?.children, predicate)];
}
const byId = (tree, id) => elements(tree, element => element.props?.id === id)[0];

test("manual edits survive context changes and validation only reports local results", () => {
  const harness = formHarness({ service: "cloud-solutions", source: "service" });
  let tree = harness.render();
  assert.equal(byId(tree, "contact-service").props.value, "cloud-solutions");
  byId(tree, "contact-service").props.onChange({ target: { value: "technology-consulting" } });
  tree = harness.render({ service: "software-engineering" });
  assert.equal(byId(tree, "contact-service").props.value, "technology-consulting");
  for (const field of ["name", "email", "company", "description"]) {
    byId(tree, `contact-${field}`).props.onChange({ target: { value: valid[field] } });
  }
  byId(tree, "contact-consent").props.onChange({ target: { checked: true } });
  tree = harness.render();
  elements(tree, element => element.type === "button")[0].props.onClick();
  tree = harness.render();
  assert.ok(elements(tree, element => element.props?.role === "status")[0].props.children.includes("no fueron enviados ni almacenados"));
  assert.equal(byId(tree, "contact-name").props.value, valid.name);
  byId(tree, "contact-email").props.onChange({ target: { value: "incorrecto" } });
  tree = harness.render();
  elements(tree, element => element.type === "button")[0].props.onClick();
  tree = harness.render();
  assert.equal(byId(tree, "contact-email").props["aria-invalid"], true);
  assert.equal(byId(tree, "contact-name").props.value, valid.name);
  assert.equal(byId(tree, "contact-description").props.value, valid.description);
});

async function submitWith(status, body) {
  const requests = [];
  const harness = formHarness({}, {
    window: {}, AbortController, AbortSignal, crypto: { randomUUID: () => `key-${requests.length}` },
    async fetch(url, options) {
      if (!options.method) return { ok: true, json: async () => ({ enabled: true, privacyVersion: "review-v999" }) };
      requests.push(options);
      return { status, json: async () => body };
    },
  });
  harness.render();
  await new Promise(resolve => setImmediate(resolve));
  let tree = harness.render();
  for (const field of ["name", "email", "company", "service", "description"]) byId(tree, `contact-${field}`).props.onChange({ target: { value: valid[field] } });
  byId(tree, "contact-consent").props.onChange({ target: { checked: true } });
  tree = harness.render();
  await elements(tree, element => element.type === "button")[0].props.onClick();
  tree = harness.render();
  return { harness, requests, tree, message: elements(tree, element => element.props?.role === "status")[0].props.children };
}

test("the form submits the version it displayed, never a server-provided one, mode or date", async () => {
  const { requests } = await submitWith(409, { error: "idempotency_conflict" });
  const body = JSON.parse(requests[0].body);
  assert.equal(body.privacyVersion, "review-v5");
  assert.deepEqual(Object.keys(body).sort(), ["privacyVersion", "values"]);
});

test("the form confirms only a valid reference and does not depend on internal notification states", async () => {
  const reference = "a".repeat(64);
  for (const status of [200, 201]) for (const extra of [{}, { notification: "queued" }]) {
    const { message, tree } = await submitWith(status, { reference, mode: "test", ...extra });
    assert.ok(message.includes(`Prueba almacenada. Referencia: ${reference}`));
    assert.ok(!/correo/i.test(message));
    assert.equal(elements(tree, element => element.type === "button")[0].props.disabled, true);
  }
  for (const body of [{}, { reference: "a".repeat(63) }, { reference: "persona@example.com" }, { reference: null, notification: "held" }]) {
    const { harness, requests, message } = await submitWith(201, body);
    assert.ok(message.includes("No se confirmó el almacenamiento"));
    await elements(harness.render(), element => element.type === "button")[0].props.onClick();
    assert.equal(requests.length, 2);
    assert.equal(requests[0].headers["Idempotency-Key"], requests[1].headers["Idempotency-Key"]);
  }
});

test("the description field shows and announces the confidentiality warning", () => {
  const { ContactForm } = load("src/components/contact/ContactForm.tsx");
  const html = renderToStaticMarkup(React.createElement(ContactForm, { context: {} }));
  const warning = /<p id="contact-confidentiality"[^>]*>([^<]*)<\/p>/.exec(html)?.[1] ?? "";
  for (const text of ["contraseñas", "credenciales", "información confidencial"]) assert.ok(warning.includes(text), text);
  const field = /<textarea\b[^>]*>/.exec(html)[0];
  assert.match(field, /aria-describedby="[^"]*\bcontact-confidentiality\b/);
});

test("an outdated version clears consent, keeps the text and never resends", async () => {
  const { harness, requests, tree, message } = await submitWith(409, { error: "privacy_version_outdated" });
  assert.equal(requests.length, 1);
  assert.equal(byId(tree, "contact-consent").props.checked, false);
  assert.equal(byId(tree, "contact-description").props.value, valid.description);
  for (const text of ["no se almacenó", "conserva el texto", "política actualizada", "recarga la página"]) assert.ok(message.includes(text), text);
  // Without a new acceptance, another click stops at local validation.
  await elements(tree, element => element.type === "button")[0].props.onClick();
  assert.equal(requests.length, 1);
  assert.ok(byId(harness.render(), "contact-consent-error"));
});

test("other conflicts keep the acceptance and their own message", async () => {
  const { tree, message } = await submitWith(409, { error: "idempotency_conflict" });
  assert.equal(byId(tree, "contact-consent").props.checked, true);
  assert.ok(message.includes("La clave de esta prueba"));
  assert.ok(!message.includes("aviso de privacidad"));
});
