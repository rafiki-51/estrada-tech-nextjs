import type { Metadata } from "next";
import { BlogIndex } from "@/components/blog/BlogIndex";
import { getVisibleBlogPosts } from "@/lib/blog/content";
import { toSummary } from "@/lib/blog/posts";
import { blogIndexMetadata } from "@/lib/blog/seo";
import { pageAlternates, siteUrl } from "@/lib/site-metadata";

export function generateMetadata(): Metadata {
  return blogIndexMetadata({ siteUrl, alternates: pageAlternates });
}

export default function BlogPage() {
  // Only summaries reach the client filter; article bodies stay on the server.
  return <BlogIndex posts={getVisibleBlogPosts().map(toSummary)} />;
}
