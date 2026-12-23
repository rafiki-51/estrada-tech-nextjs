import { contactHref } from "@/lib/contact/navigation";
import Link from "next/link";
import type { Service } from "@/types/service";
import type { ServicePageContent } from "@/types/service-page";
import { ServiceHeroGraphic } from "./ServiceHeroGraphic";
import styles from "./services.module.css";

export function ServiceHero({ service, hero }: { service: Service; hero: ServicePageContent["hero"] }) {
  const highlightAt = hero.highlight ? hero.title.indexOf(hero.highlight) : -1;
  return (
    <section className={styles.hero} aria-labelledby="service-title">
      <div className={styles.shell}>
        <nav aria-label="Ruta de navegación" className={styles.breadcrumb}>
          <ol><li><Link href="/">Inicio</Link></li><li><Link href="/#soluciones">Soluciones</Link></li><li aria-current="page">{service.spanishName}</li></ol>
        </nav>
        <div className={styles.heroGrid}>
          <div><p className="eyebrow">{service.spanishName}</p><h1 id="service-title">{highlightAt >= 0 && hero.highlight ? <>{hero.title.slice(0, highlightAt)}<span className={styles.titleAccent}>{hero.highlight}</span>{hero.title.slice(highlightAt + hero.highlight.length)}</> : hero.title}</h1><p className={styles.lead}>{hero.description}</p>
            <div className="button-row"><Link href={contactHref({ service: service.slug, source: "service" })} className="button button-primary">{hero.primaryLabel}</Link><Link href="#catalogo" className="button button-secondary">{hero.secondaryLabel}</Link></div>
          </div>
          <ServiceHeroGraphic name={hero.graphic} />
        </div>
      </div>
    </section>
  );
}
