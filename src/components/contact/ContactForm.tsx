"use client";

import { useEffect, useRef, useState } from "react";
import { contact } from "@/content/contact";
import { contactServiceOptions } from "@/lib/contact/navigation";
import { contactFieldErrors, contactSchema, PRIVACY_NOTICE } from "@/lib/contact/schema";
import type { ContactContext, ContactErrors, ContactField, ContactReviewState, ContactValues } from "@/types/contact";
import styles from "./contact.module.css";

const fieldLabels: Record<ContactField, string> = {
  name: "Nombre", email: "Correo electrónico", company: "Empresa u organización",
  service: "Servicio de interés", description: "Descripción de la necesidad", consent: "Autorización de prueba",
};
const sourceLabels = { home: "Página de inicio", service: "Página de servicio", portfolio: "Portafolio" };

export function ContactForm({ context }: { context: ContactContext }) {
  // Navigation supplies an initial suggestion only. Later renders never replace edits.
  const [values, setValues] = useState<ContactValues>(() => ({ name: "", email: "", company: "", service: context.service ?? "", description: "", consent: false }));
  const [errors, setErrors] = useState<ContactErrors>({});
  const [state, setState] = useState<ContactReviewState>("editing");
  const [receiving, setReceiving] = useState(false);
  const [delivery, setDelivery] = useState("");
  const inFlight = useRef(false);
  const idempotencyKey = useRef<string | null>(null);
  const summary = useRef<HTMLDivElement>(null);
  const status = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const controller = new AbortController();
    fetch("/api/contact", { cache: "no-store", signal: controller.signal })
      .then(async response => { if (response.ok && (await response.json()).enabled === true) setReceiving(true); })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (state === "invalid") summary.current?.focus();
    if (["validated-locally", "stored", "failed"].includes(state)) status.current?.focus();
  }, [state, errors]);

  function update<K extends ContactField>(field: K, value: ContactValues[K]) {
    if (inFlight.current) return;
    idempotencyKey.current = null;
    setDelivery("");
    setValues(previous => ({ ...previous, [field]: value }));
    setErrors(previous => ({ ...previous, [field]: undefined }));
    setState("editing");
  }

  async function validate() {
    if (inFlight.current) return;
    const result = contactSchema.safeParse(values);
    if (!result.success) {
      setErrors(contactFieldErrors(result.error));
      setState("invalid");
    } else {
      setErrors({});
      if (!receiving) { setState("validated-locally"); return; }
      inFlight.current = true;
      setState("sending");
      idempotencyKey.current ??= crypto.randomUUID();
      try {
        const response = await fetch("/api/contact", {
          method: "POST", credentials: "same-origin", cache: "no-store",
          headers: { "Content-Type": "application/json", "Idempotency-Key": idempotencyKey.current },
          body: JSON.stringify({ values: result.data, privacyVersion: PRIVACY_NOTICE.version, ...(context.source ? { source: context.source } : {}) }),
          signal: AbortSignal.timeout(15_000),
        });
        if (response.status === 200 || response.status === 201) {
          const receipt = await response.json();
          if (!/^[a-f0-9]{64}$/.test(receipt.reference) || receipt.notification !== "held") throw new Error("Invalid receipt");
          setDelivery(`Prueba almacenada. Referencia: ${receipt.reference}. No se enviaron correos.`);
          setState("stored");
        } else if (response.status === 409 && (await response.json()).error === "privacy_version_outdated") {
          // Never resend or adopt the new version here: it was not shown to this person.
          idempotencyKey.current = null;
          setValues(previous => ({ ...previous, consent: false }));
          setDelivery("El aviso de privacidad cambió y esta consulta no se almacenó. Copiá y conservá el texto de tu consulta: al recargar se borran los campos. Después revisá la política actualizada y recargá la página para volver a aceptar.");
          setState("failed");
        } else {
          setDelivery(response.status === 429 ? "Límite de pruebas alcanzado. Esperá antes de reintentar; no cambies los datos para reintentar esta consulta." : response.status === 409 ? "La clave de esta prueba está vencida o corresponde a otros datos. Revisá la consulta antes de iniciar otra." : "No se confirmó el almacenamiento. Podés reintentar sin modificar los datos.");
          setState("failed");
        }
      } catch {
        setDelivery("No se confirmó el almacenamiento. Reintentá sin modificar los datos para evitar duplicados.");
        setState("failed");
      } finally { inFlight.current = false; }
    }
  }

  function fieldHelp(field: ContactField, help?: string) {
    return [help, errors[field] ? `contact-${field}-error` : undefined].filter(Boolean).join(" ") || undefined;
  }

  return <section className={styles.formPanel} role="form" aria-labelledby="contact-form-title" aria-describedby="contact-review-notice">
    <p className="eyebrow">AMBIENTE DE REVISIÓN</p><h2 id="contact-form-title">Contanos qué necesitás resolver.</h2>
    <p id="contact-review-notice" className={styles.reviewNotice}>{receiving ? "Formulario de prueba. Usá exclusivamente datos ficticios: se almacenan en un ambiente de pruebas. Las notificaciones permanecen retenidas y no se envían correos." : "Formulario en revisión. Usá exclusivamente datos ficticios. Recepción deshabilitada: nada se envía ni se almacena."}</p>
    {context.source && <p className={styles.note}>Origen de navegación: {sourceLabels[context.source]}.</p>}
    <p className={styles.note}>Los campos marcados con * son obligatorios para validar esta revisión.</p>
    <div ref={summary} tabIndex={-1} className={styles.errorSummary} hidden={state !== "invalid"}>
      <h3>Revisá los campos indicados</h3><ul>{Object.entries(errors).filter(([, message]) => message).map(([field, message]) => <li key={field}><a href={`#contact-${field}`}>{fieldLabels[field as ContactField]}: {message}</a></li>)}</ul>
    </div>
    {/* Only the hydrated handler can submit; no native GET can put PII in URLs. */}
    <fieldset className={styles.fields} disabled={state === "sending" || state === "stored"}><legend className={styles.srOnly}>Datos ficticios de la consulta</legend>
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
        <h3>{PRIVACY_NOTICE.title}</h3><p id="contact-consent-help">{PRIVACY_NOTICE.help}</p>
        <p id="contact-consent-version">Versión del aviso: {PRIVACY_NOTICE.version}</p>
        <p><a href="/privacy" target="_blank" rel="noopener noreferrer" className="text-link">{PRIVACY_NOTICE.link} (se abre en otra pestaña)</a></p>
        <label htmlFor="contact-consent" className={styles.checkbox}><input id="contact-consent" type="checkbox" required checked={values.consent} onChange={event => update("consent", event.target.checked)} aria-invalid={!!errors.consent} aria-describedby={fieldHelp("consent", "contact-consent-help contact-consent-version")} /><span>{PRIVACY_NOTICE.consent} * <strong>{PRIVACY_NOTICE.consentNote}</strong></span></label>
        {errors.consent && <p id="contact-consent-error" className={styles.error}>{errors.consent}</p>}
      </div>
    </fieldset>
    <button type="button" onClick={validate} disabled={state === "sending" || state === "stored"} className="button button-primary">{state === "sending" ? "Guardando prueba…" : receiving ? "Guardar consulta de prueba" : "Validar campos"}</button>
    <p ref={status} tabIndex={-1} role="status" aria-live="polite" className={styles.localStatus}>{delivery || (state === "validated-locally" ? "Los campos son válidos para esta revisión. Los datos no fueron enviados ni almacenados." : receiving ? "Recepción de pruebas habilitada; sin envío de correos." : "Validación en el navegador únicamente. No se envían solicitudes.")}</p>
    <noscript><p>La validación requiere JavaScript. Los campos no envían datos. Para contactar, utilizá los canales directos.</p></noscript>
  </section>;
}
