import type { ServicePageContent } from "@/types/service-page";
import { SolutionExampleGraphic } from "./SolutionExampleGraphic";
import styles from "./services.module.css";

export function SolutionExamplesSection({ items, intro, label }: {
  items: ServicePageContent["examples"]; intro: string; label: string;
}) {
  return (
    <section className={`${styles.section} ${styles.examplesSection}`} aria-labelledby="examples-title">
      <div className={styles.shell}>
        <p className="eyebrow">DE LA NECESIDAD A LA SOLUCIÓN</p>
        <h2 id="examples-title">¿Cómo se traduce<br /><span>en tu operación?</span></h2>
        <p className={styles.intro}>{intro}</p>
        <div className={styles.examples}>{items.map(item => (
          <article key={item.title}>
            <div className={styles.exampleIdentity}>
              <span className={styles.exampleLabel}>{label}</span>
              <h3>{item.title}</h3>
              {item.graphic && <div className={styles.exampleGraphic}><SolutionExampleGraphic name={item.graphic} /></div>}
            </div>
            <dl>
              <div><dt>Necesidad</dt><dd>{item.need}</dd></div>
              <div><dt>Solución propuesta</dt><dd>{item.solution}</dd></div>
              <div className={styles.exampleBenefit}><dt>Beneficio esperado</dt><dd>{item.benefit}</dd></div>
            </dl>
          </article>
        ))}</div>
      </div>
    </section>
  );
}
