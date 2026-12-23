import Link from "next/link";
import { services } from "@/content/services";
import { blogCategories } from "@/lib/blog/categories";
import { blogAuthor, formatLongDate, splitTitle } from "@/lib/blog/format";
import type { BlogPost, BlogPostSummary } from "@/lib/blog/posts";
import { BlogCard, DraftBadge } from "./BlogCard";
import { MarkdownContent } from "./MarkdownContent";
import { JsonLd } from "@/components/JsonLd";
import styles from "./blog.module.css";

type Props = { post: BlogPost; related: readonly BlogPostSummary[]; jsonLd: readonly unknown[] };

export function BlogArticle({ post, related, jsonLd }: Props) {
  const category = blogCategories[post.category];
  const serviceName = services.find(service => service.slug === category.serviceSlug)?.spanishName ?? "ingeniería";
  const title = splitTitle(post.title);
  const ctaLead = category.ctaTitle.slice(0, category.ctaTitle.length - category.ctaAccent.length).trim();
  return <div className={`corporate-blog ${styles.page}`}>
    {jsonLd.map((data, index) => <JsonLd key={index} data={data} />)}
    <article aria-labelledby="article-title">
      <header className={styles.articleHero}>
        <div className="section-shell">
          <nav aria-label="Ruta de navegación" className={styles.breadcrumb}>
            <ol>
              <li><Link href="/">Inicio</Link></li>
              <li><Link href="/blog">Blog</Link></li>
              <li aria-current="page">{category.label}</li>
            </ol>
          </nav>
          <p className={`eyebrow ${styles.articleEyebrow}`}>{category.label.toUpperCase()}{post.status === "draft" && <DraftBadge />}</p>
          <h1 id="article-title" className={styles.articleTitle}>{title.lead}{title.accent && <> <span>{title.accent}</span></>}</h1>
          <p className={styles.articleLead}>{post.description}</p>
          <p className={styles.articleMeta}>
            <span>{blogAuthor}</span>
            <span aria-hidden="true">·</span>
            <time dateTime={post.publishedAt}>{formatLongDate(post.publishedAt)}</time>
            <span aria-hidden="true">·</span>
            <span>{post.readingMinutes} min de lectura</span>
            {post.updatedAt && <><span aria-hidden="true">·</span><span>Actualizado el <time dateTime={post.updatedAt}>{formatLongDate(post.updatedAt)}</time></span></>}
          </p>
        </div>
      </header>
      <div className={`section-shell ${styles.articleLayout}`}>
        {post.document.toc.length > 0 && <nav className={styles.toc} aria-labelledby="toc-title">
          <h2 id="toc-title">EN ESTE ARTÍCULO</h2>
          <ol>{post.document.toc.map(entry => <li key={entry.id}><a href={`#${entry.id}`}>{entry.text}</a></li>)}</ol>
        </nav>}
        <div className={styles.articleBody}>
          <section lang="en" className={styles.abstract} aria-labelledby="abstract-title">
            <p id="abstract-title" className={styles.abstractLabel}>IN ENGLISH</p>
            <p className={styles.abstractText}>{post.abstractEn}</p>
          </section>
          <MarkdownContent document={post.document} />
        </div>
      </div>
    </article>
    <section className={styles.ctaBand} aria-labelledby="category-cta-title">
      <div className="section-shell">
        <div className="contact-panel">
          <div>
            <p className="eyebrow">{category.label.toUpperCase()}</p>
            <h2 id="category-cta-title">{ctaLead} <span>{category.ctaAccent}</span></h2>
            <p>{category.ctaText}</p>
          </div>
          <div className="contact-actions">
            <Link className="button button-primary" href="/contact">Hablemos de tu proyecto</Link>
            <Link className="text-link" href={`/services/${category.serviceSlug}`}>Conoce nuestro servicio de {serviceName} →</Link>
          </div>
        </div>
      </div>
    </section>
    {related.length > 0 && <section className={styles.relatedBand} aria-labelledby="related-title">
      <div className="section-shell">
        <p className="eyebrow">SIGUE LEYENDO</p>
        <h2 id="related-title" className={styles.relatedTitle}>Más del blog</h2>
        <div className={styles.grid}>{related.map(item => <BlogCard key={item.slug} post={item} />)}</div>
      </div>
    </section>}
  </div>;
}
