import type { ServicePageContent } from "@/types/service-page";
import styles from "./services.module.css";
export function BusinessNeedsSection({ items, intro }: { items: ServicePageContent["needs"]; intro: string }) {
  return <section className={styles.section} aria-labelledby="needs-title"><div className={`${styles.shell} ${styles.needsLayout}`}>
    <div><p className="eyebrow">EL PUNTO DE PARTIDA</p><h2 id="needs-title">Cuando la operación<br /><span>necesita algo más.</span></h2><p className={styles.intro}>{intro}</p></div>
    <div className={styles.needs}>{items.map(item => <article key={item.title}><h3>{item.title}</h3><p>{item.description}</p></article>)}</div>
  </div></section>;
}
