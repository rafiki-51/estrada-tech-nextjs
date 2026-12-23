import type { Metadata } from "next";
import { blogCategories } from "./categories";
import { organizationId } from "../organization-seo";
import { organizationLogoPath, organizationLogoSize, socialImage } from "../social-image";
import { blogAuthor } from "./format";
import type { BlogPostSummary } from "./posts";

const siteName = "Estrada Engineering";
export const blogIndexTitle = "Blog de tecnología para empresas";
export const blogIndexDescription = "Ideas sobre identidad y accesos, seguridad en la nube, IA y automatización para tomar decisiones tecnológicas con más claridad.";

export const blogPostPath = (slug: string) => `/blog/${slug}`;
const modifiedAt = (post: Pick<BlogPostSummary, "publishedAt" | "updatedAt">) => post.updatedAt ?? post.publishedAt;

type UrlHelpers = { siteUrl: (pathname: string) => string; alternates: (pathname: string) => Metadata["alternates"] };

export function blogIndexMetadata({ siteUrl, alternates }: UrlHelpers): Metadata {
  const fullTitle = `${blogIndexTitle} | ${siteName}`;
  return {
    title: { absolute: fullTitle }, description: blogIndexDescription, alternates: alternates("/blog"),
    openGraph: { title: fullTitle, description: blogIndexDescription, url: siteUrl("/blog"), siteName, locale: "es_CR", type: "website", images: [{ ...socialImage(siteUrl), type: "image/png" }] },
    twitter: { card: "summary_large_image", title: fullTitle, description: blogIndexDescription, images: [socialImage(siteUrl)] },
  };
}

export function blogPostMetadata(post: BlogPostSummary, { siteUrl, alternates }: UrlHelpers): Metadata {
  // Articles use an absolute <title> (no site suffix). seoTitle, when present, replaces the
  // title in <title>, og:title and twitter:title only; h1, listing and JSON-LD keep `title`.
  const metaTitle = post.seoTitle ?? post.title;
  const path = blogPostPath(post.slug);
  return {
    title: { absolute: metaTitle }, description: post.description, alternates: alternates(path),
    // Drafts are never indexable, whatever the environment policy (defense in depth).
    ...(post.status === "draft" ? { robots: { index: false, follow: false } } : {}),
    openGraph: {
      type: "article", title: metaTitle, description: post.description, url: siteUrl(path), siteName, locale: "es_CR",
      publishedTime: post.publishedAt, modifiedTime: modifiedAt(post), section: blogCategories[post.category].label, authors: [blogAuthor],
      images: [{ ...socialImage(siteUrl), type: "image/png" }],
    },
    twitter: { card: "summary_large_image", title: metaTitle, description: post.description, images: [socialImage(siteUrl)] },
  };
}

export function blogPostingJsonLd(post: BlogPostSummary, siteUrl: (pathname: string) => string) {
  const organization = { "@type": "Organization", name: blogAuthor, url: siteUrl("/") };
  // Google asks for the publisher logo as an image (>= 112x112); the approved asset is 512x512.
  // The publisher is the same organization entity the home page declares (@id).
  const publisher = { ...organization, "@id": organizationId(siteUrl), logo: { "@type": "ImageObject", url: siteUrl(organizationLogoPath), ...organizationLogoSize } };
  return {
    "@context": "https://schema.org", "@type": "BlogPosting",
    headline: post.title, description: post.description,
    datePublished: post.publishedAt, dateModified: modifiedAt(post), inLanguage: "es",
    articleSection: blogCategories[post.category].label,
    author: organization, publisher,
    mainEntityOfPage: { "@type": "WebPage", "@id": siteUrl(blogPostPath(post.slug)) },
  };
}

export function blogBreadcrumbJsonLd(post: Pick<BlogPostSummary, "slug" | "title">, siteUrl: (pathname: string) => string) {
  return {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Inicio", item: siteUrl("/") },
      { "@type": "ListItem", position: 2, name: "Blog", item: siteUrl("/blog") },
      { "@type": "ListItem", position: 3, name: post.title, item: siteUrl(blogPostPath(post.slug)) },
    ],
  };
}

// Kept here for callers that already import it from the blog SEO helpers.
export { serializeJsonLd } from "../json-ld";

export type SitemapEntry = { url: string; lastModified?: string };

// Published articles only, regardless of the caller (drafts never reach the sitemap).
export function blogSitemapEntries(posts: readonly Pick<BlogPostSummary, "slug" | "status" | "publishedAt" | "updatedAt">[], siteUrl: (pathname: string) => string): SitemapEntry[] {
  return [
    { url: siteUrl("/blog") },
    ...posts.filter(post => post.status === "published").map(post => ({ url: siteUrl(blogPostPath(post.slug)), lastModified: modifiedAt(post) })),
  ];
}
