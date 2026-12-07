import type { Service } from "@/types/service";
import type { ServicePageContent } from "@/types/service-page";
import { ServiceHero } from "./ServiceHero";
import { BusinessNeedsSection } from "./BusinessNeedsSection";
import { ServiceCatalogSection } from "./ServiceCatalogSection";
import { SolutionExamplesSection } from "./SolutionExamplesSection";
import { ServiceProcessSection } from "./ServiceProcessSection";
import { ServiceContactSection } from "./ServiceContactSection";
import { ServiceIcon } from "@/components/ServiceIcon";
import styles from "./services.module.css";

export function ServicePage({ service, content }: { service: Service; content: ServicePageContent }) {
  return (
    <div className={`commercial-service-page ${styles.page}`}>
      <ServiceHero service={service} hero={content.hero} />
      <BusinessNeedsSection items={content.needs} intro={content.needsIntro} />
      <ServiceCatalogSection items={content.catalog} heading={content.catalogHeading} />
      <SolutionExamplesSection items={content.examples} intro={content.examplesIntro} label={content.exampleLabel} />
      <section className={`${styles.section} ${styles.criteriaSection}`} aria-labelledby="criteria-title">
        <div className={styles.shell}>
          <p className="eyebrow">CRITERIOS DE DISEÑO</p>
          <h2 id="criteria-title">Pensado para funcionar.<br /><span>Pensado para continuar.</span></h2>
          <div className={styles.criteria}>{content.criteria.map(item => (
            <article key={item.title}><ServiceIcon name={item.icon} /><h3>{item.title}</h3><p>{item.description}</p></article>
          ))}</div>
        </div>
      </section>
      <ServiceProcessSection items={content.process} />
      <ServiceContactSection contact={content.contact} serviceSlug={service.slug} />
    </div>
  );
}
