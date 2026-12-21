// Client-safe: contains only editorial labels, never article bodies.
export const blogCategoryIds = ["identidad-accesos", "seguridad-nube", "ia-automatizacion", "ingenieria-software"] as const;
export type BlogCategoryId = (typeof blogCategoryIds)[number];

export type BlogCategory = {
  id: BlogCategoryId;
  label: string;
  serviceSlug: "cybersecurity" | "cloud-solutions" | "ai-automation" | "software-engineering";
  serviceName: string;
  ctaTitle: string;
  // Trailing part of ctaTitle shown in the accent color.
  ctaAccent: string;
  ctaText: string;
};

// Service names match src/content/services.ts, the names shown elsewhere on the site.
export const blogCategories: Readonly<Record<BlogCategoryId, BlogCategory>> = {
  "identidad-accesos": {
    id: "identidad-accesos",
    label: "Identidad y accesos",
    serviceSlug: "cybersecurity",
    serviceName: "Cybersecurity",
    ctaTitle: "¿Necesitas ordenar los accesos de tu empresa?",
    ctaAccent: "de tu empresa?",
    ctaText: "Revisamos quién tiene acceso a qué y te proponemos un modelo de permisos claro, por etapas.",
  },
  "seguridad-nube": {
    id: "seguridad-nube",
    label: "Seguridad en la nube",
    serviceSlug: "cloud-solutions",
    serviceName: "Cloud Solutions",
    ctaTitle: "¿Quieres llevar tu operación a la nube con seguridad?",
    ctaAccent: "con seguridad?",
    ctaText: "Evaluamos tu entorno actual y te proponemos una arquitectura protegida, con controles claros desde el inicio.",
  },
  "ia-automatizacion": {
    id: "ia-automatizacion",
    label: "IA y automatización",
    serviceSlug: "ai-automation",
    serviceName: "AI & Automation",
    ctaTitle: "¿Tienes tareas repetitivas que podrías automatizar?",
    ctaAccent: "que podrías automatizar?",
    ctaText: "Identificamos los procesos con más impacto y te ayudamos a automatizarlos con IA de forma responsable.",
  },
  "ingenieria-software": {
    id: "ingenieria-software",
    label: "Ingeniería de software",
    serviceSlug: "software-engineering",
    serviceName: "Software Engineering",
    ctaTitle: "¿Necesitas un sistema a la medida de tu negocio?",
    ctaAccent: "a la medida de tu negocio?",
    ctaText: "Diseñamos y construimos contigo software mantenible, alineado con tus procesos y objetivos.",
  },
};

export const orderedBlogCategories: readonly BlogCategory[] = blogCategoryIds.map(id => blogCategories[id]);
