import type { Metadata } from "next";
import { CorporateAbout } from "@/components/about/CorporateAbout";
import { openGraphImages, pageAlternates, siteUrl, twitterImages } from "@/lib/site-metadata";

const title = "Sobre Estrada Engineering";
const description = "Conocé el propósito, los valores, el enfoque tecnológico integral y el liderazgo de Estrada Engineering.";
export const metadata: Metadata = {
  title: { absolute: title }, description,
  alternates: pageAlternates("/about"),
  openGraph: { title, description, url: siteUrl("/about"), siteName: "Estrada Engineering", type: "website", locale: "es_CR", images: openGraphImages },
  twitter: { card: "summary_large_image", title, description, images: twitterImages },
};
export default function AboutPage() { return <CorporateAbout />; }
