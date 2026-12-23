import { z } from "zod";

// Pure module: no clock, environment, SDK or network. The payload depends only on
// the stored document, so every attempt for one event sends identical bytes.
// Plain JavaScript because the Job image contains neither the TypeScript sources
// nor their aliases; tests/contact-notification-email.test.mjs keeps both in step.

export const sender = "notifications@notify.estradatechsolutions.com";
export const recipient = "rafael.estrada@estradatechsolutions.com";

// Only DEV is approved to send. Any other environment fails instead of guessing.
const subjectPrefixes = { dev: "[DEV]" };

// The keys must match the service slugs of contactServiceOptions (src/lib/contact/navigation.ts)
// plus "orientation"; tests/contact.test.mjs checks it. The English labels are intentional:
// this internal email is not shown to visitors, who see the Spanish names on the site.
export const serviceLabels = {
  "software-engineering": "Software Engineering",
  "cloud-solutions": "Cloud Solutions",
  "ai-automation": "AI & Automation",
  "cybersecurity": "Cybersecurity",
  "digital-transformation": "Digital Transformation",
  "technology-consulting": "Technology Consulting",
  "orientation": "Necesito orientación / No estoy seguro",
};

// Same limits as CONTACT_LIMITS (src/lib/contact/schema.ts), in code points.
const text = max => z.string().refine(value => Array.from(value).length <= max);
const requestSchema = z.object({
  reference: z.string().regex(/^[a-f0-9]{64}$/),
  createdAt: z.number().int().min(0).max(8_640_000_000_000_000),
  businessStatus: z.enum(["new", "active", "closed", "spam"]),
  name: text(120).min(1),
  // Becomes a header: control characters are rejected here, never cleaned up.
  email: z.string().max(254).email().refine(value => !/\p{Cc}/u.test(value)),
  company: text(160),
  service: z.enum(Object.keys(serviceLabels)),
  description: text(4000).min(1),
});

/** Validates exactly the stored fields that the email uses; null when any is unusable. */
export function parseCommercialRequest(id, data) {
  const parsed = requestSchema.safeParse(data);
  return parsed.success && parsed.data.reference === id ? parsed.data : null;
}

const clean = value => value.replace(/\r\n?|[\u0085\u2028\u2029]/g, "\n").replace(/[^\P{Cc}\n\t]/gu, "");
// Single-line values cannot introduce a line that imitates another labelled field.
const cleanLine = value => clean(value).replace(/[\n\t]+/g, " ").trim();

// Costa Rica is UTC-6 all year. Computed by hand because Intl output may change
// between ICU versions, which would alter the payload of an event in progress.
const utc = time => new Date(time).toISOString().slice(0, 19).replace("T", " ");
const received = time => `${utc(time - 6 * 3_600_000)} (America/Costa_Rica) / ${utc(time)} (UTC)`;

/** Builds the provider payload from a request returned by parseCommercialRequest. */
export function commercialEmail(request, environment) {
  if (!Object.hasOwn(subjectPrefixes, environment)) throw new Error("unsupported_environment");
  const service = serviceLabels[request.service];
  const company = cleanLine(request.company);
  return JSON.stringify({
    from: sender,
    to: [recipient],
    reply_to: request.email,
    subject: `${subjectPrefixes[environment]} Nueva solicitud comercial · ${service} · ref ${request.reference.slice(0, 8)}`,
    text: [
      `Referencia: ${request.reference}`,
      `Fecha de recepción: ${received(request.createdAt)}`,
      `Servicio: ${service}`,
      `Nombre: ${cleanLine(request.name)}`,
      ...(company ? [`Empresa: ${company}`] : []),
      `Correo: ${request.email}`,
      "",
      "Descripción:",
      clean(request.description),
    ].join("\n"),
  });
}
