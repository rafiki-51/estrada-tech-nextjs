import type { Metadata } from "next";
import type { ProfileLocale } from "@/types/founder-profile";

export function getProfileMetadata(locale: ProfileLocale): Metadata {
  const english = locale === "en";
  const title = english ? "Rafael Estrada | Professional Profile" : "Rafael Estrada | Perfil profesional";
  const description = english
    ? "Rafael Estrada's professional profile: IAM, cloud security, cryptographic keys, digital certificates, software development and automation."
    : "Perfil profesional de Rafael Estrada: IAM, seguridad cloud, claves criptográficas, certificados digitales, desarrollo y automatización.";
  const canonical = `https://estradatechsolutions.com/${english ? "en-profile" : "professional-profile"}`;
  return {
    title, description,
    alternates: { canonical, languages: { es: "https://estradatechsolutions.com/professional-profile", en: "https://estradatechsolutions.com/en-profile" } },
    openGraph: { title: `${title} | Estrada Engineering`, description, url: canonical, siteName: "Estrada Engineering", type: "profile", locale: english ? "en_US" : "es_CR", alternateLocale: english ? ["es_CR"] : ["en_US"] },
    twitter: { card: "summary", title: `${title} | Estrada Engineering`, description },
  };
}
