import type { CommercialItem, ServicePageContent } from "@/types/service-page";
import { CommercialIcon } from "./CommercialIcon";
import styles from "./services.module.css";
export function ServiceCatalogSection({ items, heading }: { items: CommercialItem[]; heading: ServicePageContent["catalogHeading"] }) {
  return <section id="catalogo" className={`${styles.section} ${styles.catalogSection}`} aria-labelledby="catalog-title"><div className={styles.shell}>
    <div className={styles.headingRow}><div><p className="eyebrow">CATÁLOGO DE SERVICIOS</p><h2 id="catalog-title">{heading.title}<br /><span>{heading.accent}</span></h2></div><p>{heading.description}</p></div>
    <div className={styles.catalog}>{items.map(item => <article className={styles.catalogItem} key={item.id}><div className={styles.catalogIcon}><CommercialIcon name={item.icon} /></div><h3>{item.title}</h3><p>{item.description}</p><p className={styles.scope}><span>{heading.examplesLabel}</span>{item.scope}</p></article>)}</div>
    <p className={styles.note}>Cada proyecto comienza con una evaluación de tus necesidades para definir el alcance y la propuesta de trabajo.</p>
  </div></section>;
}
