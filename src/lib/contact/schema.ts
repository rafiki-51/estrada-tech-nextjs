import { z } from "zod";
import { isContactService } from "./navigation";
import type { ContactErrors, ContactField } from "@/types/contact";

export const CONTACT_LIMITS = { name: 120, email: 254, company: 160, descriptionMin: 20, descriptionMax: 4000 } as const;

// Text and version travel together: the form sends the version of the text it shows.
// review-v3 covers this notice and the /privacy draft. Any change to either
// requires a new version and fingerprint (tests/privacy.test.mjs), after archiving
// the superseded text in docs/privacy-history.
export const PRIVACY_NOTICE = {
  version: "review-v3",
  title: "Aviso de consentimiento de prueba",
  help: "El aviso definitivo, la aprobación legal y la eliminación automática de datos están pendientes. Esta aceptación es únicamente de prueba y no constituye un consentimiento comercial definitivo.",
  link: "Consultar el borrador de la política de privacidad",
  consent: "Autorizo el tratamiento de mis datos para atender esta consulta.",
  consentNote: "(Aceptación de prueba con datos ficticios)",
} as const;
// Older versions stay well-formed so that stored requests can be recognized on retry.
export const privacyVersionSchema = z.string().regex(/^review-v[1-9][0-9]{0,3}$/);

const length = (value: string) => Array.from(value).length;

// Reusable in a future server boundary; client validation is not a security control.
export const contactSchema = z.strictObject({
  name: z.string().trim().min(1, "Indicá tu nombre.").refine(value => length(value) <= CONTACT_LIMITS.name, "El nombre admite hasta 120 caracteres."),
  email: z.string().trim().min(1, "Indicá tu correo electrónico.").max(CONTACT_LIMITS.email, "El correo admite hasta 254 caracteres.").email("Revisá el formato del correo electrónico."),
  company: z.string().trim().refine(value => length(value) <= CONTACT_LIMITS.company, "La empresa admite hasta 160 caracteres."),
  service: z.string().refine(isContactService, "Seleccioná un servicio o la opción de orientación."),
  description: z.string().trim()
    .refine(value => length(value) >= CONTACT_LIMITS.descriptionMin, "Describí la necesidad con al menos 20 caracteres.")
    .refine(value => length(value) <= CONTACT_LIMITS.descriptionMax, "La descripción admite hasta 4.000 caracteres."),
  consent: z.literal(true, { error: "Marcá la autorización de prueba para continuar." }),
});

const fields: readonly ContactField[] = ["name", "email", "company", "service", "description", "consent"];
export function contactFieldErrors(error: z.ZodError): ContactErrors {
  const errors: ContactErrors = {};
  for (const issue of error.issues) {
    const field = issue.path[0] as ContactField;
    if (fields.includes(field) && !errors[field]) errors[field] = issue.message;
  }
  return errors;
}
