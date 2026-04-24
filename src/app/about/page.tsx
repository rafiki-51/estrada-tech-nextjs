export default function AboutPage() {
  return (
    <section className="py-20">
      <p className="mb-4 text-sm font-semibold uppercase tracking-[0.3em] text-blue-400">
        Sobre mí
      </p>

      <h1 className="max-w-4xl text-4xl md:text-6xl font-bold tracking-tight mb-8">
        Ingeniería, seguridad y automatización con enfoque práctico.
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6 text-gray-300 text-lg leading-relaxed">
          <p>
            Soy Rafael Estrada, profesional de tecnología enfocado en Identity
            and Access Management, seguridad cloud, criptografía aplicada y
            automatización de procesos técnicos.
          </p>

          <p>
            Mi experiencia combina operaciones de IAM, gestión de llaves en
            Google Cloud KMS, ciclo de vida de certificados digitales, revisiones
            preliminares de seguridad y desarrollo de herramientas internas para
            optimizar tareas repetitivas.
          </p>

          <p>
            Me interesa construir soluciones que no solo funcionen, sino que
            sean seguras, mantenibles y útiles para equipos reales. Esta página
            reúne mis proyectos, aprendizajes y artículos técnicos como parte de
            mi evolución hacia roles de mayor impacto en cloud security,
            arquitectura y automatización.
          </p>
        </div>

        <aside className="rounded-3xl border border-gray-800 bg-gray-900/60 p-6">
          <h2 className="text-xl font-bold mb-4">Áreas de enfoque</h2>

          <ul className="space-y-3 text-gray-300">
            <li>Identity & Access Management</li>
            <li>Google Cloud Security</li>
            <li>Cryptography & KMS</li>
            <li>Certificate Lifecycle Management</li>
            <li>Automation with Python</li>
            <li>Terraform & Cloud Infrastructure</li>
            <li>Security Architecture Reviews</li>
          </ul>
        </aside>
      </div>

      <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="rounded-3xl border border-gray-800 p-6">
          <h3 className="text-2xl font-bold mb-2">IAM</h3>
          <p className="text-gray-400">
            Gestión de accesos, cuentas de servicio, controles de privilegios y
            soporte a procesos de seguridad empresarial.
          </p>
        </div>

        <div className="rounded-3xl border border-gray-800 p-6">
          <h3 className="text-2xl font-bold mb-2">Cloud</h3>
          <p className="text-gray-400">
            Experiencia práctica con Google Cloud, KMS, Cloud Run, Cloud Storage
            y despliegues orientados a seguridad.
          </p>
        </div>

        <div className="rounded-3xl border border-gray-800 p-6">
          <h3 className="text-2xl font-bold mb-2">Automation</h3>
          <p className="text-gray-400">
            Construcción de herramientas para reducir trabajo manual, analizar
            tickets y acelerar procesos operativos.
          </p>
        </div>
      </div>
    </section>
  );
}