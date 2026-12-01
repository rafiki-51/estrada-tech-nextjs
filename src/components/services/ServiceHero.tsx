import Link from "next/link";
import type { Service } from "@/types/service";
import type { ServicePageContent } from "@/types/service-page";
import styles from "./services.module.css";

export function ServiceHero({ service, hero }: { service: Service; hero: ServicePageContent["hero"] }) {
  const highlightAt = hero.highlight ? hero.title.indexOf(hero.highlight) : -1;
  return (
    <section className={styles.hero} aria-labelledby="service-title">
      <div className={styles.shell}>
        <nav aria-label="Ruta de navegación" className={styles.breadcrumb}>
          <ol><li><Link href="/">Inicio</Link></li><li><Link href="/#soluciones">Soluciones</Link></li><li aria-current="page">{service.name}</li></ol>
        </nav>
        <div className={styles.heroGrid}>
          <div><p className="eyebrow">{service.name}</p><h1 id="service-title">{highlightAt >= 0 && hero.highlight ? <>{hero.title.slice(0, highlightAt)}<span className={styles.titleAccent}>{hero.highlight}</span>{hero.title.slice(highlightAt + hero.highlight.length)}</> : hero.title}</h1><p className={styles.lead}>{hero.description}</p>
            <div className="button-row"><Link href="/contact" className="button button-primary">{hero.primaryLabel}</Link><Link href="#catalogo" className="button button-secondary">{hero.secondaryLabel}</Link></div>
          </div>
          <svg className={styles.graphic} viewBox="0 0 420 340" fill="none" aria-hidden="true" focusable="false">
            <defs><linearGradient id="software-surface" x1="50" y1="50" x2="370" y2="300" gradientUnits="userSpaceOnUse"><stop stopColor="#1d416b" /><stop offset="1" stopColor="#101d31" /></linearGradient></defs>
            <path d="M85 95H40v170h80m195-170h65v170h-80" stroke="#5288bd" strokeWidth="2" />
            <rect x="70" y="45" width="280" height="195" rx="14" fill="url(#software-surface)" stroke="#689acb" />
            <path d="M70 82h280" stroke="#689acb" /><circle cx="89" cy="64" r="3" fill="#93cfff" /><circle cx="101" cy="64" r="3" fill="#93cfff" />
            <rect x="93" y="104" width="60" height="112" rx="6" fill="#0d1a2c" stroke="#355e8a" />
            <path d="M104 123h37m-37 16h27m-27 16h32m-32 16h22" stroke="#78a8d5" strokeWidth="3" strokeLinecap="round" />
            <path d="m211 119-21 19 21 19m45-38 21 19-21 19m-17-44-11 51" stroke="#a5d9ff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="175" y="182" width="150" height="34" rx="6" fill="#2269b5" fillOpacity=".35" stroke="#568ac3" />
            <rect x="125" y="255" width="170" height="58" rx="12" fill="#142d49" stroke="#6aa6df" />
            <path d="M210 240v15m-59 29h32m54 0h32" stroke="#7fbfff" strokeWidth="2" />
            <path d="m200 284 10-10 10 10-10 10Z" fill="#8ecbff" />
            <circle cx="40" cy="170" r="6" fill="#93cfff" /><circle cx="380" cy="170" r="6" fill="#93cfff" />
          </svg>
        </div>
      </div>
    </section>
  );
}
