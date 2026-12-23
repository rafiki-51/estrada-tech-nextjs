import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

// Closed list from tests/seo-metadata.test.mjs, extended with the forms found in the
// voseo inventory. The privacy policy (src/content/privacy.ts) is covered separately
// because its text is versioned; the English profile and the blog have their own rules.
const voseo = [
  "explorá", "conocé", "contactá", "contanos", "escribinos", "podés", "querés", "tenés", "sabés", "necesitás", "mirá", "descubrí", "hablá", "pedí", "vos", "sos",
  "usá", "utilizá", "revisá", "seleccioná", "indicá", "describí", "marcá", "compartí", "compartás", "copiá", "conservá", "recargá", "esperá", "reintentá",
  "incorporá", "conectá", "modernizá", "evaluá", "definí", "decidás", "proporcionás", "aceptás", "escribís",
];
const voseoPattern = new RegExp(`(?<![\\p{L}\\p{N}])(?:${voseo.join("|")})(?![\\p{L}\\p{N}])`, "iu");

const skipped = new Set([path.join("src", "content", "blog"), path.join("src", "app", "en-profile"), path.join("src", "content", "privacy.ts")]);
function files(dir, found = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (skipped.has(full)) continue;
    if (entry.isDirectory()) files(full, found);
    else if (/\.(tsx?|mjs)$/.test(entry.name)) found.push(full);
  }
  return found;
}

test("the matcher recognizes voseo and accepts tuteo", () => {
  for (const text of ["Explorá nuestros servicios", "Contanos qué necesitás", "No compartás datos", "Revisá la consulta"]) assert.match(text, voseoPattern);
  for (const text of ["Explora el portafolio", "Cuéntanos qué necesitas", "No compartas datos", "Revisa la consulta", "Escríbenos"]) assert.doesNotMatch(text, voseoPattern);
});

test("no visible text in src/ contains voseo", () => {
  const list = files("src");
  assert.ok(list.length > 50, "the scan must cover the source tree");
  assert.ok(list.some(file => file.endsWith("ContactForm.tsx")) && list.some(file => file.endsWith("services.ts")));
  assert.ok(!list.some(file => file.endsWith("privacy.ts")) && !list.some(file => file.includes("en-profile")));
  for (const file of list) {
    fs.readFileSync(file, "utf8").split(/\r?\n/).forEach((line, index) => {
      assert.doesNotMatch(line, voseoPattern, `${file}:${index + 1}: ${line.trim().slice(0, 160)}`);
    });
  }
});
