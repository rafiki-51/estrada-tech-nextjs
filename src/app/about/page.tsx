import type { Metadata } from "next";
import { CorporateAbout } from "@/components/about/CorporateAbout";
import { openGraphImages, pageAlternates, siteUrl, twitterImages } from "@/lib/site-metadata";

const title = "Nosotros: ingeniería con criterio";
const fullTitle = `${title} | Estrada Engineering`;
const description = "Conoce el propósito, los valores y el enfoque de Estrada Engineering: ingeniería integral de software, cloud, IA y seguridad.";
export const metadata: Metadata = {
  title, description,
  alternates: pageAlternates("/about"),
  openGraph: { title: fullTitle, description, url: siteUrl("/about"), siteName: "Estrada Engineering", type: "website", locale: "es_CR", images: openGraphImages },
  twitter: { card: "summary_large_image", title: fullTitle, description, images: twitterImages },
};
export default function AboutPage() { return <CorporateAbout />; }
