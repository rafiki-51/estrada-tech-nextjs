import { contact } from "@/content/contact";
import styles from "./contact.module.css";

export function ContactChannels() {
  return <section className={styles.channels} aria-labelledby="channels-title">
    <p className="eyebrow">CONTACTO DIRECTO</p><h2 id="channels-title">Empecemos una conversación.</h2>
    <p>Estos canales están disponibles para conversar sobre tu necesidad tecnológica.</p>
    <div><h3>Correo corporativo</h3><a href={contact.emailHref}>{contact.email}</a></div>
    <div><h3>LinkedIn</h3><a href={contact.linkedIn} target="_blank" rel="noopener noreferrer">Conectar en LinkedIn <span className={styles.linkHint}>(nueva pestaña)</span></a></div>
    <p className={styles.note}>{contact.warning}</p>
  </section>;
}
