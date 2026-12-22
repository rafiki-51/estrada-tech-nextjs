import "server-only";
import type { Metadata } from "next";
import { appConfig } from "@/lib/app-config";
import { socialImage } from "@/lib/social-image";

export function siteUrl(pathname: string) {
  return new URL(pathname, appConfig.origin).toString();
}

// Same origin as siteUrl(): relative metadata URLs and absolute ones always agree.
export const metadataBase = new URL(appConfig.origin);

// Site-wide social image with absolute URL, size and alt. Pages that define their
// own openGraph/twitter must pass these, because Next replaces (does not merge) them.
const image = socialImage(siteUrl);
export const openGraphImages = [{ ...image, type: "image/png" }];
export const twitterImages = [image];

export function pageAlternates(pathname: string, languages?: Record<string, string>): Metadata["alternates"] {
  if (!appConfig.indexable) return undefined;
  return { canonical: siteUrl(pathname), ...(languages ? { languages: Object.fromEntries(Object.entries(languages).map(([locale, path]) => [locale, siteUrl(path)])) } : {}) };
}

export const robotsPolicy: Metadata["robots"] = { index: appConfig.indexable, follow: appConfig.indexable };
