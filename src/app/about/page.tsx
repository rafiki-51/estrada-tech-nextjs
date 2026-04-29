export default function AboutPage() {
  const focusAreas = [
    "Identity & Access Management",
    "Cloud Security",
    "Google Cloud KMS",
    "Certificate Lifecycle Management",
    "Security Architecture Reviews",
    "Software Development",
    "Automation",
    "Databases",
    "Cloud Infrastructure",
  ];

  const techStack = [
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
    "Keyfactor",
  ];

  return (
    <section className="py-20">
      <p className="mb-4 text-sm font-semibold uppercase tracking-[0.3em] text-blue-400">
        Sobre mí
      </p>

      <h1 className="max-w-5xl text-4xl md:text-6xl font-bold tracking-tight mb-8">
        Construyo soluciones seguras, funcionales y mantenibles combinando
        desarrollo, cloud, IAM y automatización.
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6 text-gray-300 text-lg leading-relaxed">
          <p>
            Soy Rafael Estrada, profesional de tecnología enfocado en Identity
            and Access Management, cloud security, desarrollo de software,
            automatización y diseño de soluciones prácticas para entornos reales.
          </p>

          <p>
            Mi experiencia combina operaciones de IAM, gestión de llaves en
            Google Cloud KMS, ciclo de vida de certificados digitales, revisiones
            preliminares de seguridad, análisis de arquitectura y desarrollo de
            herramientas para optimizar procesos técnicos.
          </p>

          <p>
            Además de mi enfoque en seguridad, he desarrollado aplicaciones web,
            sistemas administrativos, plataformas académicas, prototipos de
            e-commerce, aplicaciones colaborativas y soluciones con bases de
            datos relacionales. Me interesa construir software que no solo se vea
            bien, sino que resuelva problemas concretos.
          </p>

          <p>
            Mi objetivo profesional es crecer hacia roles de mayor impacto en
            cloud security, arquitectura, automatización e ingeniería de
            soluciones, combinando criterio técnico, visión de producto y buenas
            prácticas de seguridad.
          </p>
        </div>

        <aside className="rounded-3xl border border-gray-800 bg-gray-900/60 p-6">
          <h2 className="text-xl font-bold mb-4">Áreas de enfoque</h2>

          <div className="flex flex-wrap gap-2">
            {focusAreas.map((area) => (
              <span
                key={area}
                className="rounded-full border border-gray-700 px-3 py-1 text-sm text-gray-300"
              >
                {area}
              </span>
            ))}
          </div>
        </aside>
      </div>

      <div className="mt-14">
        <h2 className="text-3xl font-bold mb-6">Perfil técnico</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-3xl border border-gray-800 bg-gray-900/60 p-6">
            <h3 className="text-2xl font-bold mb-3">Security & IAM</h3>
            <p className="text-gray-400 leading-relaxed">
              Gestión de accesos, cuentas de servicio, llaves criptográficas,
              certificados digitales, revisiones de seguridad y soporte a
              procesos empresariales de identidad.
            </p>
          </div>

          <div className="rounded-3xl border border-gray-800 bg-gray-900/60 p-6">
            <h3 className="text-2xl font-bold mb-3">Software Development</h3>
            <p className="text-gray-400 leading-relaxed">
              Desarrollo de aplicaciones web y de escritorio usando tecnologías
              como React, Next.js, TypeScript, C#, PHP, ASP.NET, WinForms,
              Bootstrap y Tailwind CSS.
            </p>
          </div>

          <div className="rounded-3xl border border-gray-800 bg-gray-900/60 p-6">
            <h3 className="text-2xl font-bold mb-3">Cloud & Automation</h3>
            <p className="text-gray-400 leading-relaxed">
              Experiencia práctica con Google Cloud, Cloud KMS, Cloud Run,
              Terraform, Jenkins, automatización con Python y diseño de flujos
              para reducir trabajo manual.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-14">
        <h2 className="text-3xl font-bold mb-6">Tecnologías y herramientas</h2>

        <div className="flex flex-wrap gap-3">
          {techStack.map((tech) => (
            <span
              key={tech}
              className="rounded-full border border-gray-700 bg-gray-900/60 px-4 py-2 text-sm text-gray-300 hover:border-blue-500/60 transition"
            >
              {tech}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-14 rounded-3xl border border-blue-500/40 bg-blue-500/10 p-8">
        <h2 className="text-3xl font-bold mb-4">Cómo aporto valor</h2>

        <p className="text-gray-300 text-lg leading-relaxed">
          Puedo apoyar equipos que necesiten construir aplicaciones, automatizar
          procesos, integrar sistemas, trabajar con bases de datos, mejorar
          flujos operativos, revisar diseños desde una perspectiva de seguridad
          o implementar soluciones cloud. Mi fortaleza está en conectar
          seguridad, desarrollo y operación para entregar soluciones útiles,
          claras y mantenibles.
        </p>
      </div>
    </section>
  );
}