import Link from "next/link";

const projects = [
  {
    title: "PetHealth Record",
    slug: "pethealth",
    category: "Product / Full Stack",
    description:
      "Plataforma digital para gestión de historiales médicos de mascotas con arquitectura modular y múltiples servicios.",
    tech: ["React", "TypeScript", "Vite", "Architecture"],
  },
  {
    title: "Academic Management System",
    slug: "academic-system",
    category: "Backend / PHP",
    description:
      "Sistema académico multi-rol con gestión de usuarios, matrícula, notas, asistencia y arquitectura MVC personalizada.",
    tech: ["PHP", "MySQL", "MVC", "POO"],
  },
  {
    title: "Amipet",
    slug: "amipet",
    category: "E-commerce / Cloud",
    description:
      "MVP de e-commerce para mascotas con catálogo dinámico, rutas por producto y enfoque en delivery local.",
    tech: ["Next.js", "TypeScript", "Tailwind"],
  },
  {
    title: "Band Tour Management",
    slug: "bandtour",
    category: "Web App / MVC",
    description:
      "Sistema de gestión de conciertos con CRUD completo, autenticación y panel administrativo.",
    tech: ["ASP.NET MVC", "C#", "Razor"],
  },
  {
    title: "Gym Payment System",
    slug: "gym-system",
    category: "Web Forms",
    description:
      "Sistema web para gestión de membresías, pagos y facturación con autenticación y operaciones CRUD.",
    tech: ["ASP.NET", "SQL Server", "ADO.NET"],
  },
  {
    title: "Car Rental System",
    slug: "rentacar",
    category: "Desktop App",
    description:
      "Aplicación en C# para cálculo de alquiler de vehículos con lógica de negocio, impuestos y recargos.",
    tech: ["C#", "WinForms", "BLL/DAL"],
  },
  {
  title: "Product Comparator Demo",
  slug: "product-comparator",
  category: "Frontend / UX",
  description:
    "Prototipo funcional de una plataforma de comparación de productos con búsqueda, visualización de precios y badges.",
  tech: ["JavaScript", "HTML", "CSS", "Bootstrap"],
  },
  {
  title: "Roomies Shopping List",
  slug: "roomies",
  category: "Web App / Realtime",
  description:
    "Aplicación colaborativa en React y Firebase para gestionar listas de compras compartidas en tiempo real.",
  tech: ["React", "Firebase", "JavaScript"],
  },
];

export default function ProjectsPage() {
  return (
    <section className="py-20">
      <p className="mb-4 text-sm font-semibold uppercase tracking-[0.3em] text-blue-400">
        Portafolio
      </p>

      <h1 className="text-4xl md:text-6xl font-bold tracking-tight mb-6">
        Proyectos que conectan ingeniería, seguridad y producto.
      </h1>

      <p className="max-w-3xl text-gray-300 text-lg mb-12">
        Una selección de proyectos académicos, personales y técnicos donde aplico
        desarrollo web, cloud, IAM, automatización y pensamiento de arquitectura.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {projects.map((project) => (
          <Link key={project.title} href={`/projects/${project.slug}`}>
            <article className="h-full rounded-3xl border border-gray-800 bg-gray-900/60 p-6 hover:border-blue-500/60 hover:bg-gray-900 transition cursor-pointer">
              <p className="text-sm text-blue-400 mb-3">{project.category}</p>

              <h2 className="text-2xl font-bold mb-3">{project.title}</h2>

              <p className="text-gray-400 leading-relaxed mb-6">
                {project.description}
              </p>

              <div className="flex flex-wrap gap-2">
                {project.tech.map((item) => (
                  <span
                    key={item}
                    className="rounded-full border border-gray-700 px-3 py-1 text-sm text-gray-300"
                  >
                    {item}
                  </span>
                ))}
              </div>

              <p className="mt-6 text-sm font-medium text-blue-400">
                Ver detalle →
              </p>
            </article>
          </Link>
        ))}
      </div>
    </section>
  );
}