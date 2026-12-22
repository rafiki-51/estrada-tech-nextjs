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
    serviceSlug: "cybersecurity",
    serviceName: "Cybersecurity",
    ctaTitle: "¿Tu entorno en la nube está configurado de forma segura?",
    ctaAccent: "configurado de forma segura?",
    ctaText: "Revisamos permisos, redes, configuraciones y cifrado de tu entorno en la nube y te proponemos mejoras priorizadas según el riesgo.",
  },
  "ia-automatizacion": {
    id: "ia-automatizacion",
    label: "IA y automatización",
    serviceSlug: "ai-automation",
    serviceName: "AI & Automation",
    ctaTitle: "¿Quieres llevar la IA de la prueba a tus procesos?",
    ctaAccent: "de la prueba a tus procesos?",
    ctaText: "Identificamos un proceso con impacto medible y te ayudamos a integrar la IA en él, con seguridad y supervisión humana.",
  },
  "ingenieria-software": {
    id: "ingenieria-software",
    label: "Ingeniería de software",
    serviceSlug: "software-engineering",
    serviceName: "Software Engineering",
    ctaTitle: "¿Necesitas un sistema a la medida de tu negocio?",
    ctaAccent: "a la medida de tu negocio?",
    ctaText: "Diseñamos y construimos contigo software mantenible, integrado con tus sistemas y alineado con tus procesos.",
  },
};

export const orderedBlogCategories: readonly BlogCategory[] = blogCategoryIds.map(id => blogCategories[id]);
