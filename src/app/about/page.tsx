import type { Metadata } from "next";
import { CorporateAbout } from "@/components/about/CorporateAbout";

const title = "Sobre Estrada Engineering";
const description = "Conocé el propósito, los valores, el enfoque tecnológico integral y el liderazgo de Estrada Engineering.";
export const metadata: Metadata = {
  title: { absolute: title }, description,
  alternates: { canonical: "https://estradatechsolutions.com/about" },
  openGraph: { title, description, url: "https://estradatechsolutions.com/about", siteName: "Estrada Engineering", type: "website", locale: "es_CR" },
  twitter: { card: "summary", title, description },
};
export default function AboutPage() { return <CorporateAbout />; }
