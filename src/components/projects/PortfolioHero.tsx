import Link from "next/link";
import styles from "./projects.module.css";
export function PortfolioHero() {
  return <section className={styles.hero} aria-labelledby="portfolio-title"><div className={styles.shell}><p className="eyebrow">PORTAFOLIO DE INGENIERÍA</p><h1 id="portfolio-title">Ingeniería que convierte<br /><span>ideas en soluciones.</span></h1><p className={styles.lead}>Explora proyectos propios, académicos y laboratorios técnicos en infraestructura cloud, seguridad, datos y desarrollo de software.</p><div className="button-row"><Link href="#catalogo" className="button button-primary">Explorar el portafolio</Link><Link href="/contact" className="button button-secondary">Conversemos</Link></div><p className={styles.editorialNote}>El portafolio reúne desarrollos propios, académicos, prototipos y laboratorios. La información describe cada proyecto según el contexto disponible, sin atribuir implementaciones para clientes.</p></div></section>;
}
