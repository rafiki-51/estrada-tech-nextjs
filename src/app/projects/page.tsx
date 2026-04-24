const projects = [
  {
    title: "Amipet",
    category: "E-commerce / Cloud",
    description:
      "MVP para una plataforma de venta de productos para mascotas con delivery local, construido con enfoque mobile-first y preparado para despliegue cloud.",
    tech: ["Next.js", "TypeScript", "Tailwind", "PostgreSQL", "GCP"],
  },
  {
    title: "PetHealth Record",
    category: "Academic / Product Design",
    description:
      "Sistema de expediente veterinario digital donde el dueño controla el acceso a la información médica de sus mascotas.",
    tech: ["Scrum", "Azure DevOps", "UML", "Product Design"],
  },
  {
    title: "IAM Automation Toolkit",
    category: "Security Automation",
    description:
      "Concepto de herramientas para automatizar análisis de solicitudes IAM, extracción de datos de tickets y validaciones previas de seguridad.",
    tech: ["Python", "IAM", "ServiceNow", "Automation"],
  },
  {
    title: "Cloud Security Labs",
    category: "Learning / Cloud",
    description:
      "Laboratorios prácticos enfocados en Terraform, Google Cloud, seguridad cloud, despliegues controlados e infraestructura como código.",
    tech: ["Terraform", "GCP", "Cloud Run", "KMS", "Security"],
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
          <article
            key={project.title}
            className="rounded-3xl border border-gray-800 bg-gray-900/60 p-6 hover:border-blue-500/60 transition"
          >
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
          </article>
        ))}
      </div>
    </section>
  );
}