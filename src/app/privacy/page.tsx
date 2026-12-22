import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isPrivacyDraftAvailable } from "@/lib/privacy/availability";
import { openGraphImages, pageAlternates, siteUrl, twitterImages } from "@/lib/site-metadata";

const title = "Política de privacidad (borrador)";
const description = "Borrador no vigente de la política de privacidad de Estrada Engineering, pendiente de aprobación legal.";

export function generateMetadata(): Metadata {
  if (!isPrivacyDraftAvailable()) notFound();
  const fullTitle = `${title} | Estrada Engineering`;
  return {
    title, description, alternates: pageAlternates("/privacy"),
    // A draft is never indexable, regardless of the environment policy.
    robots: { index: false, follow: false },
    openGraph: { title: fullTitle, description, url: siteUrl("/privacy"), siteName: "Estrada Engineering", locale: "es_CR", type: "website", images: openGraphImages },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: twitterImages },
  };
}

export default async function PrivacyPage() {
  if (!isPrivacyDraftAvailable()) notFound();
  const { PrivacyPolicy } = await import("@/components/privacy/PrivacyPolicy");
  return <PrivacyPolicy />;
}
