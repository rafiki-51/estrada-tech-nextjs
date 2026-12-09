import type { Metadata } from "next";
import { CorporateAbout } from "@/components/about/CorporateAbout";
import { pageAlternates, siteUrl } from "@/lib/site-metadata";

const title = "Sobre Estrada Engineering";
const description = "Conocé el propósito, los valores, el enfoque tecnológico integral y el liderazgo de Estrada Engineering.";
export const metadata: Metadata = {
  title: { absolute: title }, description,
  alternates: pageAlternates("/about"),
  openGraph: { title, description, url: siteUrl("/about"), siteName: "Estrada Engineering", type: "website", locale: "es_CR" },
  twitter: { card: "summary", title, description },
};
export default function AboutPage() { return <CorporateAbout />; }
