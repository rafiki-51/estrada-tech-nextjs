import type { Metadata } from "next";
import type { ProfileLocale } from "@/types/founder-profile";
import { openGraphImages, pageAlternates, siteUrl, twitterImages } from "@/lib/site-metadata";

export function getProfileMetadata(locale: ProfileLocale): Metadata {
  const english = locale === "en";
  const title = english ? "Rafael Estrada | Professional Profile" : "Rafael Estrada | Perfil profesional";
  const description = english
    ? "Rafael Estrada's professional profile: IAM, cloud security, cryptographic keys, digital certificates, software development and automation."
    : "Perfil profesional de Rafael Estrada: IAM, seguridad cloud, claves criptográficas, certificados digitales, desarrollo y automatización.";
  const pathname = `/${english ? "en-profile" : "professional-profile"}`;
  const canonical = siteUrl(pathname);
  return {
    title, description,
    alternates: pageAlternates(pathname, { es: "/professional-profile", en: "/en-profile" }),
    openGraph: { title: `${title} | Estrada Engineering`, description, url: canonical, siteName: "Estrada Engineering", type: "profile", locale: english ? "en_US" : "es_CR", alternateLocale: english ? ["es_CR"] : ["en_US"], images: openGraphImages },
    twitter: { card: "summary_large_image", title: `${title} | Estrada Engineering`, description, images: twitterImages },
  };
}
