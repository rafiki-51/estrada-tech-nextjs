import type { MetadataRoute } from "next";
import { appConfig } from "@/lib/app-config";
import { siteUrl } from "@/lib/site-metadata";
import { getPublishedProjects } from "@/lib/projects";
import { getEnabledServicePages } from "@/content/service-pages";
import { getPublishedBlogPosts } from "@/lib/blog/content";
import { buildSitemapEntries } from "@/lib/sitemap-entries";
export default function sitemap(): MetadataRoute.Sitemap {
  if (!appConfig.indexable) return [];
  return buildSitemapEntries({
    indexable: appConfig.indexable,
    servicePaths: getEnabledServicePages().map(({ service }) => `/services/${service.slug}`),
    projectPaths: getPublishedProjects().map(project => `/projects/${project.slug}`),
    blogPosts: getPublishedBlogPosts(),
    siteUrl,
  });
}
