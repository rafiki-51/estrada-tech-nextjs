import styles from "./contact.module.css";

export function ContactNextSteps({ localReview }: { localReview: boolean }) {
  const steps = localReview ? [
    ["Recepción", "El futuro formulario registrará la solicitud. La revisión actual admite únicamente datos ficticios de prueba."],
    ["Contexto", "La atención comenzará por revisar la necesidad y el alcance planteados."],
    ["Conversación", "El seguimiento permitirá aclarar detalles y evaluar un posible siguiente paso."],
  ] : [
    ["Escribinos", "Utilizá el correo corporativo o LinkedIn y compartí el contexto general de tu necesidad."],
    ["Revisemos el contexto", "La conversación comienza por comprender el problema y sus prioridades."],
    ["Definamos el siguiente paso", "Evaluemos si podemos ayudarte y qué alcance tendría continuar."],
  ];
  return <section className={styles.steps} aria-labelledby="contact-steps-title">
    <p className="eyebrow">UN PROCESO CLARO</p><h2 id="contact-steps-title">{localReview ? "Proceso previsto de atención" : "Cómo iniciar la conversación"}</h2>
    <ol>{steps.map(([title, description], index) => <li key={title}><span aria-hidden="true">0{index + 1}</span><h3>{title}</h3><p>{description}</p></li>)}</ol>
  </section>;
}
