import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogArticle } from "@/components/blog/BlogArticle";
import { getBlogPost, getVisibleBlogPosts } from "@/lib/blog/content";
import { relatedPosts, toSummary } from "@/lib/blog/posts";
import { blogBreadcrumbJsonLd, blogPostMetadata, blogPostingJsonLd } from "@/lib/blog/seo";
import { pageAlternates, siteUrl } from "@/lib/site-metadata";

type Props = { params: Promise<{ slug: string }> };

// Only articles visible in this build profile are generated; any other slug is a 404.
export const dynamicParams = false;
export function generateStaticParams() {
  return getVisibleBlogPosts().map(post => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = getBlogPost((await params).slug);
  if (!post) notFound();
  return blogPostMetadata(toSummary(post), { siteUrl, alternates: pageAlternates });
}

export default async function BlogPostPage({ params }: Props) {
  const post = getBlogPost((await params).slug);
  if (!post) notFound();
  const summary = toSummary(post);
  const related = relatedPosts(post, getVisibleBlogPosts()).map(toSummary);
  return <BlogArticle post={post} related={related} jsonLd={[blogPostingJsonLd(summary, siteUrl), blogBreadcrumbJsonLd(summary, siteUrl)]} />;
}
