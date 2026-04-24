import Link from "next/link";

export default function ContactPage() {
  return (
    <section className="py-20 max-w-3xl mx-auto">
      <p className="mb-4 text-sm font-semibold uppercase tracking-[0.3em] text-blue-400 text-center">
        Contacto
      </p>

      <h1 className="text-4xl md:text-6xl font-bold text-center mb-6">
        Hablemos.
      </h1>

      <p className="text-gray-300 text-lg text-center mb-12">
        Si te interesa colaborar, conversar sobre tecnología o explorar
        oportunidades en cloud security e IAM, podés contactarme directamente.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

        {/* EMAIL */}
        <div className="rounded-3xl border border-gray-800 p-6 text-center hover:border-blue-500/60 transition">
          <h2 className="text-xl font-bold mb-2">Email</h2>
          <p className="text-gray-400 mb-4">
            Contacto directo para propuestas y oportunidades.
          </p>
          <a
            href="mailto:rafael.estrada@estradatechsolutions.com"
            className="text-blue-400 hover:underline"
          >
            rafael.estrada@estradatechsolutions.com
          </a>
        </div>

        {/* LINKEDIN */}
        <div className="rounded-3xl border border-gray-800 p-6 text-center hover:border-blue-500/60 transition">
          <h2 className="text-xl font-bold mb-2">LinkedIn</h2>
          <p className="text-gray-400 mb-4">
            Perfil profesional y networking.
          </p>
          <Link
            href="https://www.linkedin.com/in/rafael-estrada-54326213/"
            className="text-blue-400 hover:underline"
          >
            Ver perfil
          </Link>
        </div>

      </div>

      <div className="mt-12 text-center text-gray-400 text-sm">
        <p>
          Respondo normalmente en un plazo de 24–48 horas.
        </p>
      </div>
    </section>
  );
}