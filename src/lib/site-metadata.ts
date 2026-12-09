import "server-only";
import type { Metadata } from "next";
import { appConfig } from "@/lib/app-config";

export function siteUrl(pathname: string) {
  return new URL(pathname, appConfig.origin).toString();
}

export function pageAlternates(pathname: string, languages?: Record<string, string>): Metadata["alternates"] {
  if (!appConfig.indexable) return undefined;
  return { canonical: siteUrl(pathname), ...(languages ? { languages: Object.fromEntries(Object.entries(languages).map(([locale, path]) => [locale, siteUrl(path)])) } : {}) };
}

export const robotsPolicy: Metadata["robots"] = { index: appConfig.indexable, follow: appConfig.indexable };
