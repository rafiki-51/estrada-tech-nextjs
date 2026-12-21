import { blogSitemapEntries, type SitemapEntry } from "@/lib/blog/seo";
import type { BlogPostSummary } from "@/lib/blog/posts";

// Approved public routes only; comprehensive SEO remains in phase 7.
export const staticSitemapPaths = ["/", "/about", "/projects", "/contact", "/professional-profile", "/en-profile"] as const;

type SitemapInput = {
  indexable: boolean;
  servicePaths: readonly string[];
  projectPaths: readonly string[];
  blogPosts: readonly Pick<BlogPostSummary, "slug" | "status" | "publishedAt" | "updatedAt">[];
  siteUrl: (pathname: string) => string;
};

export function buildSitemapEntries({ indexable, servicePaths, projectPaths, blogPosts, siteUrl }: SitemapInput): SitemapEntry[] {
  if (!indexable) return [];
  return [
    ...[...staticSitemapPaths, ...servicePaths, ...projectPaths].map(path => ({ url: siteUrl(path) })),
    ...blogSitemapEntries(blogPosts, siteUrl),
  ];
}
