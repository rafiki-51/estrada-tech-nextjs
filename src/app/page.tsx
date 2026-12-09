import type { Metadata } from "next";
import { HeroSection } from "@/components/home/HeroSection";
import { pageAlternates } from "@/lib/site-metadata";
import { ServicesSection } from "@/components/home/ServicesSection";
import { DifferentiatorsSection } from "@/components/home/DifferentiatorsSection";
import { ProcessSection } from "@/components/home/ProcessSection";
import { FeaturedProjectsSection } from "@/components/home/FeaturedProjectsSection";
import { ContactSection } from "@/components/home/ContactSection";
export const metadata: Metadata = {
    title: { absolute: "Estrada Engineering | Software, Cloud y Soluciones Tecnológicas" },
    description: "Explorá soluciones de software, cloud, automatización y seguridad para los retos de tu empresa con Estrada Engineering.",
    alternates: pageAlternates("/"),
};
export default function Home() { return <div className="corporate-home"><HeroSection /><ServicesSection /><DifferentiatorsSection /><ProcessSection /><FeaturedProjectsSection /><ContactSection /></div>; }
