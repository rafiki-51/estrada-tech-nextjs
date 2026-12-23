import styles from "./contact.module.css";

export function ContactHero() {
  return <section className={styles.hero} aria-labelledby="contact-title">
    <p className="eyebrow">CONVERSEMOS</p>
    <h1 id="contact-title">El siguiente paso empieza<br /><span>por entender tu reto.</span></h1>
    <p>Cuéntanos qué necesita resolver tu empresa. Revisemos el contexto para identificar un posible siguiente paso y un alcance claro.</p>
  </section>;
}
