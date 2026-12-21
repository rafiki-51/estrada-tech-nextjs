import Link from "next/link";
import { blogCategories } from "@/lib/blog/categories";
import { blogAuthor, formatLongDate } from "@/lib/blog/format";
import type { BlogPostSummary } from "@/lib/blog/posts";
import { BlogCategoryIcon } from "./BlogCategoryIcon";
import styles from "./blog.module.css";

export function DraftBadge() {
  return <span className={styles.draftBadge}>Borrador</span>;
}

export function BlogCard({ post }: { post: BlogPostSummary }) {
  const category = blogCategories[post.category];
  return <article className={styles.card}>
    <div className={styles.cardVisual} aria-hidden="true">
      <BlogCategoryIcon category={post.category} size={56} />
    </div>
    <div className={styles.cardBody}>
      <p className={styles.cardMeta}>
        <span>{category.label}</span>
        <span aria-hidden="true">·</span>
        <span>{post.readingMinutes} min de lectura</span>
        {post.status === "draft" && <DraftBadge />}
      </p>
      <h2><Link href={`/blog/${post.slug}`} className={styles.cardLink}>{post.title}</Link></h2>
      <p className={styles.cardDescription}>{post.description}</p>
      <div className={styles.cardFooter}>
        <span>{blogAuthor} · <time dateTime={post.publishedAt}>{formatLongDate(post.publishedAt)}</time></span>
        <span className={styles.readMore} aria-hidden="true">Leer artículo →</span>
      </div>
    </div>
  </article>;
}
