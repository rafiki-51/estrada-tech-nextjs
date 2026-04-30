import Link from "next/link";

export default function ContactPage() {
  return (
    <section className="py-20 max-w-4xl mx-auto">
      <p className="mb-4 text-sm font-semibold uppercase tracking-[0.3em] text-blue-400 text-center">
        Contacto
      </p>

      <h1 className="text-4xl md:text-6xl font-bold text-center mb-6">
        ¿Tenés un proyecto, una oportunidad o un reto técnico?
      </h1>

      <p className="text-gray-300 text-lg text-center mb-12">
        Estoy disponible para conversar sobre oportunidades profesionales,
        proyectos de desarrollo, automatización, IAM, cloud security y
        soluciones tecnológicas para equipos o negocios.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-3xl border border-gray-800 bg-gray-900/60 p-6 text-center hover:border-blue-500/60 transition">
          <h2 className="text-xl font-bold mb-2">Email</h2>
          <p className="text-gray-400 mb-4">
            Canal directo para propuestas, proyectos y oportunidades.
          </p>
          <a
            href="mailto:rafael.estrada@estradatechsolutions.com"
            className="text-blue-400 hover:underline"
          >
            rafael.estrada@estradatechsolutions.com
          </a>
        </div>

        <div className="rounded-3xl border border-gray-800 bg-gray-900/60 p-6 text-center hover:border-blue-500/60 transition">
          <h2 className="text-xl font-bold mb-2">LinkedIn</h2>
          <p className="text-gray-400 mb-4">
            Perfil profesional, experiencia y conexión directa.
          </p>
          <a
            href="https://www.linkedin.com/in/rafael-estrada-54326213/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-400 hover:underline"
          >
            Ver perfil
          </a>
        </div>
      </div>

      <div className="mt-12 rounded-3xl border border-blue-500/40 bg-blue-500/10 p-6 text-center">
        <p className="text-gray-300">
          Puedo aportar en desarrollo web, automatización, integración de
          sistemas, bases de datos, IAM, cloud security y diseño de soluciones
          técnicas mantenibles.
        </p>
      </div>
    </section>
  );
}
