import Link from "next/link";
import type { BlogPostSummary } from "@/lib/blog/posts";
import { BlogCatalog } from "./BlogCatalog";
import styles from "./blog.module.css";

export function BlogIndex({ posts }: { posts: readonly BlogPostSummary[] }) {
  return <div className={`corporate-blog ${styles.page}`}>
    <section className={styles.indexHero} aria-labelledby="blog-title">
      <div className={`section-shell ${styles.indexHeroGrid}`}>
        <div>
          <p className="eyebrow">BLOG</p>
          <h1 id="blog-title" className={styles.indexTitle}>Ideas para decidir mejor.<br /><span>Tecnología con criterio.</span></h1>
        </div>
        <p className={styles.indexLead}>Explicamos identidad y accesos, seguridad en la nube, IA y automatización con ejemplos reales, para que tomes decisiones tecnológicas con más claridad.</p>
      </div>
    </section>
    <section className={styles.catalogBand} aria-label="Artículos">
      <div className="section-shell">
        {posts.length
          ? <BlogCatalog posts={posts} />
          : <p className={styles.emptyState}>Muy pronto publicaremos nuestros primeros artículos.</p>}
      </div>
    </section>
    <section className={styles.ctaBand}>
      <div className="section-shell">
        <div className="contact-panel">
          <div>
            <p className="eyebrow">CONVERSEMOS</p>
            <h2>¿Qué necesita resolver <span>tu empresa?</span></h2>
            <p>Cuéntanos el reto que tienes enfrente. Te ayudamos a definir el siguiente paso con criterio técnico y de negocio.</p>
          </div>
          <div className="contact-actions">
            <Link className="button button-primary" href="/contact">Hablemos de tu proyecto</Link>
          </div>
        </div>
      </div>
    </section>
  </div>;
}
