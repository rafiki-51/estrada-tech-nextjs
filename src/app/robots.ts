import type { MetadataRoute } from "next";
import { appConfig } from "@/lib/app-config";
import { siteUrl } from "@/lib/site-metadata";
export default function robots(): MetadataRoute.Robots {
  return appConfig.indexable
    ? { rules: { userAgent: "*", allow: "/" }, sitemap: siteUrl("/sitemap.xml") }
    : { rules: { userAgent: "*", disallow: "/" } };
}
