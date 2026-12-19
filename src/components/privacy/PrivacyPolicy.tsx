import { privacyPolicy, type PrivacyBlock } from "@/content/privacy";
import styles from "./privacy.module.css";

const noteLabels = { current: "Situación actual", planned: "Previsto para producción" };

function Block({ block }: { block: PrivacyBlock }) {
  switch (block.kind) {
    case "text": return <p>{block.text}</p>;
    case "list": return <ul>{block.items.map(item => <li key={item}>{item}</li>)}</ul>;
    case "email": return <p>{block.label}: <a href={`mailto:${privacyPolicy.email}`}>{privacyPolicy.email}</a></p>;
    default: return <p className={`${styles.note} ${styles[block.kind]}`}><strong>{noteLabels[block.kind]}:</strong> {block.text}</p>;
  }
}

export function PrivacyPolicy() {
  return <article className={styles.page} aria-labelledby="privacy-title">
    <header className={styles.hero}>
      <p className="eyebrow">PRIVACIDAD Y DATOS PERSONALES</p>
      <h1 id="privacy-title">Política de privacidad</h1>
      <p className={styles.lead}>{privacyPolicy.intro}</p>
      <p className={styles.version}>{privacyPolicy.version} · Sin fecha de entrada en vigor</p>
      <p className={styles.version}>Identificador del aviso de prueba vinculado: {privacyPolicy.noticeVersion}</p>
    </header>
    <aside className={styles.draftNotice} aria-labelledby="privacy-draft-title">
      <h2 id="privacy-draft-title">Borrador no vigente</h2>
      <p>{privacyPolicy.draftNotice}</p>
      <p>Todavía no están habilitados o implementados:</p>
      <ul>{privacyPolicy.pending.map(item => <li key={item}>{item}</li>)}</ul>
    </aside>
    <div className={styles.layout}>
      <nav className={styles.toc} aria-labelledby="privacy-toc-title">
        <h2 id="privacy-toc-title">Contenido</h2>
        <ol>{privacyPolicy.sections.map(section => <li key={section.id}><a href={`#${section.id}`}>{section.title}</a></li>)}</ol>
      </nav>
      <div>{privacyPolicy.sections.map((section, index) => <section key={section.id} id={section.id} className={styles.section} aria-labelledby={`${section.id}-title`}>
        <h2 id={`${section.id}-title`}>{index + 1}. {section.title}</h2>
        {section.blocks.map((block, position) => <Block key={position} block={block} />)}
      </section>)}</div>
    </div>
  </article>;
}
