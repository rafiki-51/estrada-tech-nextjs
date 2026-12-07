import { z } from "zod";
import { isContactService } from "./navigation";
import type { ContactErrors, ContactField } from "@/types/contact";

export const CONTACT_LIMITS = { name: 120, email: 254, company: 160, descriptionMin: 20, descriptionMax: 4000 } as const;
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
  consent: z.literal(true, { error: "Marcá la autorización propuesta para revisar la validación local." }),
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
