import type { Metadata } from "next";
import { PortfolioPage } from "@/components/projects/PortfolioPage";
export const metadata: Metadata = {
  title: "Portafolio de proyectos",
  description: "Aplicaciones, plataformas digitales, sistemas de gestión y laboratorios de ingeniería del portafolio de Estrada Engineering.",
  alternates: { canonical: "https://estradatechsolutions.com/projects" },
  openGraph: { title: "Portafolio de proyectos | Estrada Engineering", description: "Explorá aplicaciones, sistemas y proyectos de innovación tecnológica.", url: "https://estradatechsolutions.com/projects", siteName: "Estrada Engineering", locale: "es_CR", type: "website" },
  twitter: { card: "summary", title: "Portafolio de proyectos | Estrada Engineering", description: "Aplicaciones, sistemas y proyectos de innovación tecnológica." },
};
export default function ProjectsPage() { return <PortfolioPage />; }
