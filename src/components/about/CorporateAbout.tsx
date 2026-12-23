import Link from "next/link";
import { company } from "@/content/company";
import { getEnabledServicePages } from "@/content/service-pages";
import { ServiceIcon } from "@/components/ServiceIcon";
import styles from "./about.module.css";

export function CorporateAbout() {
  const pillars = getEnabledServicePages().sort((a, b) => a.service.order - b.service.order);
  return (
    <div className={`corporate-about ${styles.page}`}>
      <section className={styles.hero} aria-labelledby="about-title"><div className={styles.shell}>
        <p className="eyebrow">SOBRE ESTRADA ENGINEERING</p>
        <h1 id="about-title">{company.hero.title}<br /><span>{company.hero.accent}</span></h1>
        <p className={styles.lead}>{company.hero.description}</p>
        <div className="button-row"><Link href="/#soluciones" className="button button-primary">Explorar soluciones</Link><Link href="/contact" className="button button-secondary">Conversemos</Link></div>
      </div></section>
      <section className={styles.section} aria-labelledby="who-title"><div className={`${styles.shell} ${styles.who}`}>
        <div><p className="eyebrow">QUIÉNES SOMOS</p><h2 id="who-title">Ingeniería conectada<br /><span>con la realidad del negocio.</span></h2></div>
        <div className={styles.prose}>{company.about.paragraphs.map(text => <p key={text}>{text}</p>)}<p className={styles.collaboration}>{company.about.collaboration}</p></div>
      </div></section>
      <section className={styles.purposeSection} aria-labelledby="purpose-title"><div className={styles.shell}>
        <p className="eyebrow">NUESTRO PROPÓSITO</p><h2 id="purpose-title">Una razón para construir.<br /><span>Una dirección para crecer.</span></h2>
        <div className={styles.purpose}><article><span className={styles.kicker}>LO QUE NOS MUEVE</span><h3>Misión</h3><p>{company.mission}</p></article><article><span className={styles.kicker}>HACIA DÓNDE QUEREMOS IR</span><h3>Visión</h3><p>{company.vision}</p><p className={styles.aspiration}>Nuestra aspiración empresarial.</p></article></div>
      </div></section>
      <section className={styles.section} aria-labelledby="values-title"><div className={styles.shell}>
        <div className={styles.heading}><p className="eyebrow">NUESTROS VALORES</p><h2 id="values-title">Principios que orientan<br /><span>cada decisión.</span></h2></div>
        <ul className={styles.values}>{company.values.map(value => <li key={value.title}><ServiceIcon name={value.icon} /><div><h3>{value.title}</h3><p>{value.description}</p></div></li>)}</ul>
      </div></section>
      <section className={styles.philosophy} aria-labelledby="philosophy-title"><div className={styles.shell}>
        <p className="eyebrow">NUESTRA FILOSOFÍA EMPRESARIAL</p><h2 id="philosophy-title">{company.philosophy.title}<br /><span>{company.philosophy.accent}</span></h2>
        <div className={styles.philosophyCopy}>{company.philosophy.paragraphs.map(text => <p key={text}>{text}</p>)}</div>
      </div></section>
      <section className={styles.section} aria-labelledby="approach-title"><div className={`${styles.shell} ${styles.approach}`}>
        <div><p className="eyebrow">ENFOQUE TECNOLÓGICO INTEGRAL</p><h2 id="approach-title">Distintas disciplinas.<br /><span>Una visión conectada.</span></h2><p className={styles.intro}>{company.approach}</p></div>
        <nav aria-label="Pilares de soluciones" className={styles.pillars}>{pillars.map(({ service }) => <Link key={service.id} href={`/services/${service.slug}`}><ServiceIcon name={service.icon} /><span>{service.spanishName}</span></Link>)}</nav>
      </div></section>
      <section className={styles.founderSection} aria-labelledby="founder-title"><div className={`${styles.shell} ${styles.founder}`}>
        <div><p className="eyebrow">LIDERAZGO Y TRAYECTORIA</p><h2 id="founder-title">{company.founder.name}</h2><p className={styles.role}>{company.founder.role}</p></div>
        <div className={styles.prose}>{company.founder.paragraphs.map(text => <p key={text}>{text}</p>)}<div className={styles.profileLinks}><Link href="/professional-profile" className="text-link">Ver perfil profesional</Link><Link href="/en-profile" lang="en" hrefLang="en" className="text-link">Professional profile · EN</Link></div></div>
      </div></section>
      <section className={styles.section} aria-labelledby="about-contact-title"><div className={styles.shell}><div className={styles.contact}><h2 id="about-contact-title">{company.contact.title}</h2><Link href="/contact" className="button button-primary">{company.contact.label}</Link></div></div></section>
    </div>
  );
}
