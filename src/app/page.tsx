import type { Metadata } from "next";
import { HeroSection } from "@/components/home/HeroSection";
import { openGraphImages, pageAlternates, siteUrl, twitterImages } from "@/lib/site-metadata";
import { JsonLd } from "@/components/JsonLd";
import { contact } from "@/content/contact";
import { organizationJsonLd, websiteJsonLd } from "@/lib/organization-seo";
import { ServicesSection } from "@/components/home/ServicesSection";
import { DifferentiatorsSection } from "@/components/home/DifferentiatorsSection";
import { ProcessSection } from "@/components/home/ProcessSection";
import { FeaturedProjectsSection } from "@/components/home/FeaturedProjectsSection";
import { ContactSection } from "@/components/home/ContactSection";
const title = "Estrada Engineering | Software, cloud, IA y ciberseguridad";
const description = "Ingeniería de software, cloud, inteligencia artificial y ciberseguridad para resolver los retos tecnológicos de tu empresa.";
export const metadata: Metadata = {
    title: { absolute: title },
    description,
    alternates: pageAlternates("/"),
    // Same text as the page itself (it used to inherit the generic layout copy); keeps the shared image.
    openGraph: { title, description, url: siteUrl("/"), siteName: "Estrada Engineering", locale: "es_CR", type: "website", images: openGraphImages },
    twitter: { card: "summary_large_image", title, description, images: twitterImages },
};
export default function Home() { return <div className="corporate-home"><JsonLd data={organizationJsonLd(siteUrl, contact.linkedIn)} /><JsonLd data={websiteJsonLd(siteUrl)} /><HeroSection /><ServicesSection /><DifferentiatorsSection /><ProcessSection /><FeaturedProjectsSection /><ContactSection /></div>; }
