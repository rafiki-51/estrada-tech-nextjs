import type { Metadata } from "next";
import { PortfolioPage } from "@/components/projects/PortfolioPage";
import { pageAlternates, siteUrl } from "@/lib/site-metadata";
export const metadata: Metadata = {
  title: "Portafolio de proyectos",
  description: "Aplicaciones, plataformas digitales, sistemas de gestión y laboratorios de ingeniería del portafolio de Estrada Engineering.",
  alternates: pageAlternates("/projects"),
  openGraph: { title: "Portafolio de proyectos | Estrada Engineering", description: "Explorá aplicaciones, sistemas y proyectos de innovación tecnológica.", url: siteUrl("/projects"), siteName: "Estrada Engineering", locale: "es_CR", type: "website" },
  twitter: { card: "summary", title: "Portafolio de proyectos | Estrada Engineering", description: "Aplicaciones, sistemas y proyectos de innovación tecnológica." },
};
export default function ProjectsPage() { return <PortfolioPage />; }
