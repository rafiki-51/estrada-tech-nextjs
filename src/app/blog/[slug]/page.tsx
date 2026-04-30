import Link from "next/link";
import { notFound } from "next/navigation";

const postsContent = {
  "marca-personal-ingeniero-cloud": {
    title: "Cómo estoy construyendo mi marca personal como ingeniero cloud",
    category: "Career / Cloud",
    date: "2026",
    intro:
      "Construir una marca personal técnica no se trata solo de publicar proyectos, sino de documentar el proceso, mostrar criterio y convertir el aprendizaje en evidencia.",
    sections: [
      {
        heading: "Aprender en público",
        content:
          "Cada laboratorio, proyecto o automatización puede convertirse en una pieza de portafolio. Lo importante es explicar qué problema resuelve, qué decisiones técnicas se tomaron y qué se aprendió en el proceso.",
      },
      {
        heading: "Combinar experiencia y dirección",
        content:
          "Mi experiencia en IAM, cloud security y automatización me permite construir una narrativa profesional más clara: seguridad, nube, desarrollo y operación trabajando juntos.",
      },
      {
        heading: "Convertir proyectos en evidencia",
        content:
          "Un proyecto bien explicado vale más que una lista de tecnologías. La meta es mostrar pensamiento de ingeniería, no solo capturas de pantalla o repositorios.",
      },
    ],
    conclusion:
      "Mi marca personal se está construyendo alrededor de una idea simple: aprender, construir, documentar y compartir soluciones técnicas con propósito.",
  },

  "iam-explicado-simple": {
    title: "IAM explicado simple: identidad, accesos y privilegios",
    category: "IAM",
    date: "2026",
    intro:
      "IAM significa Identity and Access Management. En palabras simples, es la forma en que una organización decide quién puede entrar, a qué puede acceder y qué puede hacer dentro de sus sistemas.",
    sections: [
      {
        heading: "Identidad: quién sos",
        content:
          "La identidad representa a una persona, aplicación, servicio o sistema. Puede ser un usuario humano, una cuenta de servicio, una aplicación interna o una integración entre plataformas.",
      },
      {
        heading: "Acceso: a qué podés entrar",
        content:
          "El acceso define los recursos disponibles para una identidad: aplicaciones, bases de datos, llaves criptográficas, buckets, servidores o herramientas corporativas.",
      },
      {
        heading: "Privilegios: qué podés hacer",
        content:
          "No es lo mismo poder ver información que poder modificarla, eliminarla o administrarla. IAM ayuda a controlar esos niveles de permiso para reducir riesgos.",
      },
      {
        heading: "Por qué importa",
        content:
          "Una mala gestión de accesos puede generar exposición de datos, abuso de privilegios o accesos innecesarios. Por eso IAM es una pieza crítica de seguridad empresarial.",
      },
    ],
    conclusion:
      "IAM no es solo crear usuarios o dar permisos. Es una disciplina para controlar riesgo, proteger información y asegurar que cada identidad tenga únicamente el acceso que necesita.",
  },

  "google-cloud-kms-conceptos-clave": {
    title: "Google Cloud KMS: conceptos clave para empezar",
    category: "Cloud Security",
    date: "2026",
    intro:
      "Google Cloud KMS permite administrar llaves criptográficas para proteger información y controlar operaciones de cifrado, descifrado y firma dentro de Google Cloud.",
    sections: [
      {
        heading: "Key rings y keys",
        content:
          "Un key ring funciona como un contenedor lógico para organizar llaves. Dentro de ese key ring se crean llaves criptográficas con propósitos específicos.",
      },
      {
        heading: "Tipos de llaves",
        content:
          "Las llaves pueden ser simétricas, asimétricas o de firma. Cada tipo responde a una necesidad distinta, como cifrar datos, validar identidad o firmar información.",
      },
      {
        heading: "Permisos y control de acceso",
        content:
          "Administrar una llave no significa que cualquier usuario pueda usarla. Los permisos IAM determinan quién puede ver, usar, administrar o rotar llaves.",
      },
      {
        heading: "Buenas prácticas",
        content:
          "Una buena gestión de KMS incluye mínimo privilegio, separación de responsabilidades, rotación controlada, revisión de permisos y trazabilidad de cambios.",
      },
    ],
    conclusion:
      "KMS no es solo una herramienta de cifrado. Es una parte central del diseño de seguridad cloud cuando se manejan datos sensibles y operaciones críticas.",
  },

  "automatizacion-script-a-producto": {
    title: "Automatización: cuando un script empieza a convertirse en producto",
    category: "Automation",
    date: "2026",
    intro:
      "Muchas soluciones empiezan como un script pequeño para resolver una tarea repetitiva. Con el tiempo, ese script puede convertirse en una herramienta útil para un equipo completo.",
    sections: [
      {
        heading: "El problema repetitivo",
        content:
          "La automatización nace cuando una tarea manual se repite muchas veces: leer tickets, extraer datos, validar campos, generar reportes o preparar información para otros procesos.",
      },
      {
        heading: "Del script a la herramienta",
        content:
          "Un script se vuelve más valioso cuando incorpora validaciones, manejo de errores, documentación, configuración y una experiencia de uso clara.",
      },
      {
        heading: "Automatizar no es solo ahorrar tiempo",
        content:
          "También reduce errores humanos, estandariza procesos y permite que el equipo se enfoque en decisiones de mayor valor.",
      },
      {
        heading: "Pensamiento de producto",
        content:
          "Cuando una automatización empieza a resolver un problema real para más personas, deja de ser solo código y empieza a comportarse como un producto interno.",
      },
    ],
    conclusion:
      "La automatización es una forma práctica de ingeniería: tomar trabajo repetitivo, entenderlo bien y convertirlo en una solución mantenible.",
  },
} as const;

export function generateStaticParams() {
  return Object.keys(postsContent).map((slug) => ({
    slug,
  }));
}

type PostKey = keyof typeof postsContent;

type BlogPostProps = {
  params: Promise<{
    slug: string;
  }>;
};

export default async function BlogPostPage({ params }: BlogPostProps) {
  const { slug } = await params;
  const post = postsContent[slug as PostKey];

  if (!post) {
    notFound();
  }

  return (
    <article className="py-20 max-w-4xl mx-auto">
      <Link
        href="/blog"
        className="mb-8 inline-flex text-sm font-medium text-blue-400 hover:text-blue-300 transition"
      >
        ← Volver al blog
      </Link>

      <div className="mb-4 flex gap-4 text-sm text-gray-400">
        <span className="text-blue-400">{post.category}</span>
        <span>{post.date}</span>
      </div>

      <h1 className="text-4xl md:text-6xl font-bold tracking-tight mb-8">
        {post.title}
      </h1>

      <p className="text-xl text-gray-300 leading-relaxed mb-12">
        {post.intro}
      </p>

      <div className="space-y-10">
        {post.sections.map((section) => (
          <section key={section.heading}>
            <h2 className="text-2xl font-bold mb-3">{section.heading}</h2>
            <p className="text-gray-400 text-lg leading-relaxed">
              {section.content}
            </p>
          </section>
        ))}
      </div>

      <div className="mt-14 rounded-3xl border border-blue-500/40 bg-blue-500/10 p-8">
        <h2 className="text-2xl font-bold mb-3">Conclusión</h2>
        <p className="text-gray-300 text-lg leading-relaxed">
          {post.conclusion}
        </p>
      </div>
    </article>
  );
}