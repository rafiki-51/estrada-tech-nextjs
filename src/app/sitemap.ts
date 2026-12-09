import type { MetadataRoute } from "next";
import { appConfig } from "@/lib/app-config";
import { siteUrl } from "@/lib/site-metadata";
import { getPublishedProjects } from "@/lib/projects";
import { getEnabledServicePages } from "@/content/service-pages";
export default function sitemap(): MetadataRoute.Sitemap {
  if (!appConfig.indexable) return [];
  // Limited to approved public routes; comprehensive SEO remains in phase 7.
  const paths = ["/", "/about", "/projects", "/contact", "/professional-profile", "/en-profile"];
  paths.push(...getEnabledServicePages().map(({ service }) => `/services/${service.slug}`));
  paths.push(...getPublishedProjects().map(project => `/projects/${project.slug}`));
  return paths.map(path => ({ url: siteUrl(path) }));
}
