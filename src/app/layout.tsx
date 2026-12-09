import "./globals.css";
import type { Metadata } from "next";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { appConfig } from "@/lib/app-config";
import { robotsPolicy } from "@/lib/site-metadata";
export const metadata: Metadata = {
    metadataBase: new URL(appConfig.origin),
    robots: robotsPolicy,
    title: { default: "Estrada Engineering | Soluciones Tecnológicas", template: "%s | Estrada Engineering" },
    description: "Ingeniería aplicada a los retos de tu negocio. Software, cloud, automatización, seguridad y consultoría tecnológica.",
    openGraph: { title: "Estrada Engineering | Soluciones Tecnológicas", description: "Software, nube, automatización y seguridad conectados con las necesidades de tu empresa.", siteName: "Estrada Engineering", locale: "es_CR", type: "website" },
    twitter: { card: "summary", title: "Estrada Engineering | Soluciones Tecnológicas", description: "Ingeniería aplicada a los retos de tu negocio." },
};
export default function RootLayout({ children }: {
    children: React.ReactNode;
}) { return <html lang="es"><body><a className="skip-link" href="#contenido">Saltar al contenido</a><SiteHeader /><main id="contenido" className="site-main" tabIndex={-1}>{children}</main><SiteFooter /></body></html>; }
