import type { ServicePageContent } from "@/types/service-page";
import { CommercialIcon } from "./CommercialIcon";
import styles from "./services.module.css";

export function ServiceProcessSection({ items }: { items: ServicePageContent["process"] }) {
  return (
    <section className={`${styles.section} ${styles.processSection}`} aria-labelledby="service-process-title">
      <div className={styles.shell}>
        <p className="eyebrow">CÓMO ABORDAMOS EL PROYECTO</p>
        <h2 id="service-process-title">Decisiones claras.<br /><span>Avances revisables.</span></h2>
        <ol className={styles.process}>{items.map((item, index) => (
          <li key={item.title}>
            <div className={styles.processVisual} aria-hidden="true"><span>{String(index + 1).padStart(2, "0")}</span><CommercialIcon name={item.icon} /></div>
            <h3>{item.title}</h3><p>{item.description}</p>
          </li>
        ))}</ol>
      </div>
    </section>
  );
}
