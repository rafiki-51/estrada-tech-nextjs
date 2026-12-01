import type { FounderProfileContent, ProfileLocale } from "@/types/founder-profile";

export const focusAreas: readonly string[] = [
  "Identity & Access Management",
  "Cloud Security",
  "Google Cloud KMS",
  "Certificate Lifecycle Management",
  "Security Architecture Reviews",
  "Software Development",
  "Automation",
  "Databases",
  "Cloud Infrastructure"
];

export const technologies: readonly string[] = [
  "C#",
  "PHP",
  "JavaScript",
  "TypeScript",
  "Python",
  "React",
  "Next.js",
  "ASP.NET MVC",
  "ASP.NET Web Forms",
  "WinForms",
  "Tailwind CSS",
  "Bootstrap",
  "MySQL",
  "SQL Server",
  "Oracle Database",
  "Firebase",
  "Google Cloud",
  "Cloud Run",
  "Cloud Storage",
  "Cloud KMS",
  "Terraform",
  "Git / GitHub",
  "Azure DevOps",
  "ServiceNow",
  "Jira",
  "Jenkins",
  "Keyfactor"
];

export const founderProfiles: Record<ProfileLocale, FounderProfileContent> = {
  "es": {
    "eyebrow": "Sobre mí",
    "title": "Construyo soluciones seguras, funcionales y mantenibles combinando desarrollo, cloud, IAM y automatización.",
    "paragraphs": [
      "Soy Rafael Estrada, profesional de tecnología enfocado en Identity and Access Management, cloud security, desarrollo de software, automatización y diseño de soluciones prácticas para entornos reales.",
      "Mi experiencia combina operaciones de IAM, gestión de llaves en Google Cloud KMS, ciclo de vida de certificados digitales, revisiones preliminares de seguridad, análisis de arquitectura y desarrollo de herramientas para optimizar procesos técnicos.",
      "Además de mi enfoque en seguridad, he desarrollado aplicaciones web, sistemas administrativos, plataformas académicas, prototipos de e-commerce, aplicaciones colaborativas y soluciones con bases de datos relacionales. Me interesa construir software que no solo se vea bien, sino que resuelva problemas concretos.",
      "Mi objetivo profesional es crecer hacia roles de mayor impacto en cloud security, arquitectura, automatización e ingeniería de soluciones, combinando criterio técnico, visión de producto y buenas prácticas de seguridad."
    ],
    "focusAreasTitle": "Áreas de enfoque",
    "technicalTitle": "Perfil técnico",
    "technologiesTitle": "Tecnologías y herramientas",
    "valueTitle": "Cómo aporto valor",
    "cards": [
      {
        "title": "Security & IAM",
        "text": "Gestión de accesos, cuentas de servicio, llaves criptográficas, certificados digitales, revisiones de seguridad y soporte a procesos empresariales de identidad."
      },
      {
        "title": "Software Development",
        "text": "Desarrollo de aplicaciones web y de escritorio usando tecnologías como React, Next.js, TypeScript, C#, PHP, ASP.NET, WinForms, Bootstrap y Tailwind CSS."
      },
      {
        "title": "Cloud & Automation",
        "text": "Experiencia práctica con Google Cloud, Cloud KMS, Cloud Run, Terraform, Jenkins, automatización con Python y diseño de flujos para reducir trabajo manual."
      }
    ],
    "valueText": "Puedo apoyar equipos que necesiten construir aplicaciones, automatizar procesos, integrar sistemas, trabajar con bases de datos, mejorar flujos operativos, revisar diseños desde una perspectiva de seguridad o implementar soluciones cloud. Mi fortaleza está en conectar seguridad, desarrollo y operación para entregar soluciones útiles, claras y mantenibles."
  },
  "en": {
    "eyebrow": "English Profile",
    "title": "Building secure, scalable and practical solutions across IAM, cloud, software development and automation.",
    "paragraphs": [
      "I am Rafael Estrada, a technology professional focused on Identity and Access Management, cloud security, software development, automation and practical solution design for real-world environments.",
      "My experience combines IAM operations, Google Cloud KMS key management, certificate lifecycle management, preliminary security reviews, architecture analysis and the development of internal tools to optimize technical processes.",
      "In addition to security, I have built web applications, administrative systems, academic platforms, e-commerce MVPs and collaborative apps, working with multiple technologies and database systems. I focus on building solutions that are not only functional, but also secure, maintainable and useful.",
      "My goal is to grow into cloud security, architecture and automation roles where I can combine engineering, security and product thinking to deliver meaningful solutions."
    ],
    "focusAreasTitle": "Focus Areas",
    "technicalTitle": "Technical Profile",
    "technologiesTitle": "Technologies & Tools",
    "valueTitle": "How I Add Value",
    "cards": [
      {
        "title": "Security & IAM",
        "text": "Access management, service accounts, cryptographic key handling, certificate lifecycle, security reviews and support for enterprise identity processes."
      },
      {
        "title": "Software Development",
        "text": "Development of web and desktop applications using React, Next.js, TypeScript, C#, PHP, ASP.NET, WinForms, Bootstrap and Tailwind CSS."
      },
      {
        "title": "Cloud & Automation",
        "text": "Hands-on experience with Google Cloud, Cloud KMS, Cloud Run, Terraform, Jenkins and automation with Python to streamline technical workflows."
      }
    ],
    "valueText": "I can contribute to teams that need to build applications, automate processes, integrate systems, work with databases, improve operational workflows, review designs from a security perspective or implement cloud solutions. My strength lies in connecting security, development and operations to deliver clear, reliable and maintainable solutions."
  }
};
