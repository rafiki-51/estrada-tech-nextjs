import type { Metadata } from "next";
import { PortfolioPage } from "@/components/projects/PortfolioPage";
import { openGraphImages, pageAlternates, siteUrl, twitterImages } from "@/lib/site-metadata";
const description = "Aplicaciones, plataformas digitales, sistemas de gestión y laboratorios de ingeniería del portafolio de Estrada Engineering.";
export const metadata: Metadata = {
  title: "Portafolio de proyectos",
  description,
  alternates: pageAlternates("/projects"),
  openGraph: { title: "Portafolio de proyectos | Estrada Engineering", description, url: siteUrl("/projects"), siteName: "Estrada Engineering", locale: "es_CR", type: "website", images: openGraphImages },
  twitter: { card: "summary_large_image", title: "Portafolio de proyectos | Estrada Engineering", description, images: twitterImages },
};
export default function ProjectsPage() { return <PortfolioPage />; }
