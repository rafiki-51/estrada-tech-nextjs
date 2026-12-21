"use client";
import { useId, useState } from "react";
import { orderedBlogCategories, type BlogCategoryId } from "@/lib/blog/categories";
import type { BlogPostSummary } from "@/lib/blog/posts";
import { BlogCard } from "./BlogCard";
import styles from "./blog.module.css";

// Filters in the browser only. The server render uses "all", so without
// JavaScript every article is listed.
export function BlogCatalog({ posts }: { posts: readonly BlogPostSummary[] }) {
  const [category, setCategory] = useState<BlogCategoryId | "all">("all");
  const resultsId = useId();
  const filtered = category === "all" ? posts : posts.filter(post => post.category === category);
  return <div>
    <div className={styles.filters} role="group" aria-label="Filtrar artículos por categoría">
      {[{ id: "all" as const, label: "Todos" }, ...orderedBlogCategories].map(item => <button key={item.id} type="button" aria-pressed={category === item.id} aria-controls={resultsId} onClick={() => setCategory(item.id)}>{item.label}</button>)}
    </div>
    <p className={styles.resultCount} role="status" aria-live="polite" aria-atomic="true">{filtered.length} {filtered.length === 1 ? "artículo" : "artículos"}</p>
    <div id={resultsId} className={styles.grid}>{filtered.map(post => <BlogCard key={post.slug} post={post} />)}</div>
    {filtered.length === 0 && <p className={styles.emptyFilter}>Todavía no hay artículos en esta categoría.</p>}
  </div>;
}
