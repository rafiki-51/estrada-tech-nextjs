"use client";

import { useEffect, useRef, useState } from "react";
import { contact } from "@/content/contact";
import { contactServiceOptions } from "@/lib/contact/navigation";
import { contactFieldErrors, contactSchema } from "@/lib/contact/schema";
import type { ContactContext, ContactErrors, ContactField, ContactReviewState, ContactValues } from "@/types/contact";
import styles from "./contact.module.css";

const fieldLabels: Record<ContactField, string> = {
  name: "Nombre", email: "Correo electrónico", company: "Empresa u organización",
  service: "Servicio de interés", description: "Descripción de la necesidad", consent: "Autorización propuesta",
};
const sourceLabels = { home: "Página de inicio", service: "Página de servicio", portfolio: "Portafolio" };

export function ContactForm({ context }: { context: ContactContext }) {
  // Navigation supplies an initial suggestion only. Later renders never replace edits.
  const [values, setValues] = useState<ContactValues>(() => ({ name: "", email: "", company: "", service: context.service ?? "", description: "", consent: false }));
  const [errors, setErrors] = useState<ContactErrors>({});
  const [state, setState] = useState<ContactReviewState>("editing");
  const summary = useRef<HTMLDivElement>(null);
  const status = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (state === "invalid") summary.current?.focus();
    if (state === "validated-locally") status.current?.focus();
  }, [state, errors]);

  function update<K extends ContactField>(field: K, value: ContactValues[K]) {
    setValues(previous => ({ ...previous, [field]: value }));
    setErrors(previous => ({ ...previous, [field]: undefined }));
    setState("editing");
  }

  function validate() {
    const result = contactSchema.safeParse(values);
    if (!result.success) {
      setErrors(contactFieldErrors(result.error));
      setState("invalid");
    } else {
      setErrors({});
      setState("validated-locally");
    }
  }

  function fieldHelp(field: ContactField, help?: string) {
    return [help, errors[field] ? `contact-${field}-error` : undefined].filter(Boolean).join(" ") || undefined;
  }

  return <section className={styles.formPanel} role="form" aria-labelledby="contact-form-title" aria-describedby="contact-review-notice">
    <p className="eyebrow">REVISIÓN LOCAL</p><h2 id="contact-form-title">Contanos qué necesitás resolver.</h2>
    <p id="contact-review-notice" className={styles.reviewNotice}>Formulario en revisión local. Usá exclusivamente datos ficticios. No existe recepción: nada se envía ni se almacena.</p>
    {context.source && <p className={styles.note}>Origen de navegación: {sourceLabels[context.source]}.</p>}
    <p className={styles.note}>Los campos marcados con * son obligatorios para validar esta revisión.</p>
    <div ref={summary} tabIndex={-1} className={styles.errorSummary} hidden={state !== "invalid"}>
      <h3>Revisá los campos indicados</h3><ul>{Object.entries(errors).filter(([, message]) => message).map(([field, message]) => <li key={field}><a href={`#contact-${field}`}>{fieldLabels[field as ContactField]}: {message}</a></li>)}</ul>
    </div>
    {/* Deliberately no HTML form, named controls or submit button: native submission
        is impossible before hydration, without JavaScript, or when scripts fail. */}
    <fieldset className={styles.fields}><legend className={styles.srOnly}>Datos ficticios de la consulta</legend>
      <div className={styles.field}><label htmlFor="contact-name">Nombre *</label>
        <input id="contact-name" type="text" autoComplete="off" required value={values.name} onChange={event => update("name", event.target.value)} aria-invalid={!!errors.name} aria-describedby={fieldHelp("name", "contact-name-help")} />
        <span id="contact-name-help" className={styles.help}>Hasta 120 caracteres. Utilizá un nombre ficticio.</span>{errors.name && <p id="contact-name-error" className={styles.error}>{errors.name}</p>}
      </div>
      <div className={styles.field}><label htmlFor="contact-email">Correo electrónico *</label>
        <input id="contact-email" type="email" autoComplete="off" required value={values.email} onChange={event => update("email", event.target.value)} aria-invalid={!!errors.email} aria-describedby={fieldHelp("email", "contact-email-help")} />
        <span id="contact-email-help" className={styles.help}>Usá un correo de ejemplo, como persona@example.com.</span>{errors.email && <p id="contact-email-error" className={styles.error}>{errors.email}</p>}
      </div>
      <div className={`${styles.field} ${styles.fullWidth}`}><label htmlFor="contact-company">Empresa u organización <span>(opcional)</span></label>
        <input id="contact-company" type="text" autoComplete="off" value={values.company} onChange={event => update("company", event.target.value)} aria-invalid={!!errors.company} aria-describedby={fieldHelp("company", "contact-company-help")} />
        <span id="contact-company-help" className={styles.help}>Hasta 160 caracteres.</span>{errors.company && <p id="contact-company-error" className={styles.error}>{errors.company}</p>}
      </div>
      <div className={`${styles.field} ${styles.fullWidth}`}><label htmlFor="contact-service">Servicio de interés *</label>
        <select id="contact-service" required value={values.service} onChange={event => update("service", event.target.value)} aria-invalid={!!errors.service} aria-describedby={fieldHelp("service")}>
          <option value="">Seleccioná una opción</option>{contactServiceOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>{errors.service && <p id="contact-service-error" className={styles.error}>{errors.service}</p>}
      </div>
      <div className={`${styles.field} ${styles.fullWidth}`}><label htmlFor="contact-description">Descripción de la necesidad o proyecto *</label>
        <textarea id="contact-description" rows={6} autoComplete="off" required value={values.description} onChange={event => update("description", event.target.value)} aria-invalid={!!errors.description} aria-describedby={fieldHelp("description", "contact-description-help contact-confidentiality")} />
        <span id="contact-description-help" className={styles.help}>Entre 20 y 4.000 caracteres. {Array.from(values.description).length.toLocaleString("es-CR")} caracteres introducidos.</span>
        <p id="contact-confidentiality" className={styles.note}>{contact.warning}</p>{errors.description && <p id="contact-description-error" className={styles.error}>{errors.description}</p>}
      </div>
      <div className={`${styles.privacy} ${styles.fullWidth}`}>
        <h3>Texto propuesto para revisión local</h3><p id="contact-consent-help">El aviso definitivo, la identidad del responsable y la retención están pendientes de aprobación. Esta casilla solo permite revisar la validación; no constituye una autorización legal definitiva.</p>
        <label htmlFor="contact-consent" className={styles.checkbox}><input id="contact-consent" type="checkbox" required checked={values.consent} onChange={event => update("consent", event.target.checked)} aria-invalid={!!errors.consent} aria-describedby={fieldHelp("consent", "contact-consent-help")} /><span>Autorizo el tratamiento de mis datos para atender esta consulta. * <strong>(Propuesta; revisión con datos ficticios)</strong></span></label>
        {errors.consent && <p id="contact-consent-error" className={styles.error}>{errors.consent}</p>}
      </div>
    </fieldset>
    <button type="button" onClick={validate} className="button button-primary">Validar campos</button>
    <p ref={status} tabIndex={-1} role="status" aria-live="polite" className={styles.localStatus}>{state === "validated-locally" ? "Los campos son válidos para revisión local. Los datos no fueron enviados ni almacenados." : "Validación local únicamente. No se envían solicitudes."}</p>
    <noscript><p>La validación local requiere JavaScript. Los campos no envían datos. Para contactar, utilizá los canales directos.</p></noscript>
  </section>;
}
