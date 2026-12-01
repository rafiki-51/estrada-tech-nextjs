import Link from "next/link";
import { founderProfiles, focusAreas, technologies } from "@/content/founder-profile";
import type { ProfileLocale } from "@/types/founder-profile";
import styles from "./profile.module.css";

export function FounderProfile({ locale }: { locale: ProfileLocale }) {
  const content = founderProfiles[locale];
  return (
    <article className={styles.profile} lang={locale}>
      <nav className={styles.navigation} aria-label={locale === "en" ? "Profile navigation" : "Navegación del perfil"}>
        <Link href="/about">Estrada Engineering</Link>
        {locale === "es" ? <Link href="/en-profile" hrefLang="en" lang="en">Professional profile · EN</Link> : <Link href="/professional-profile" hrefLang="es" lang="es">Perfil profesional · ES</Link>}
      </nav>
      <p className="eyebrow">{content.eyebrow}</p>
      <h1>{content.title}</h1>
      <div className={styles.introduction}>
        <div className={styles.biography}>{content.paragraphs.map(text => <p key={text}>{text}</p>)}</div>
        <aside className={styles.focus}><h2>{content.focusAreasTitle}</h2><ul className={styles.tags}>{focusAreas.map(area => <li key={area}>{area}</li>)}</ul></aside>
      </div>
      <section className={styles.section} aria-labelledby="technical-title"><h2 id="technical-title">{content.technicalTitle}</h2><div className={styles.cards}>{content.cards.map(card => <section key={card.title}><h3>{card.title}</h3><p>{card.text}</p></section>)}</div></section>
      <section className={styles.section} aria-labelledby="tools-title"><h2 id="tools-title">{content.technologiesTitle}</h2><ul className={styles.tags}>{technologies.map(tool => <li key={tool}>{tool}</li>)}</ul></section>
      <section className={styles.value} aria-labelledby="value-title"><h2 id="value-title">{content.valueTitle}</h2><p>{content.valueText}</p></section>
    </article>
  );
}
