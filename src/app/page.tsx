import Link from "next/link";

export default function Home() {
  return (
    <section className="min-h-[72vh] flex flex-col items-center justify-center text-center px-6">
      <p className="mb-4 text-sm font-semibold uppercase tracking-[0.3em] text-blue-400">
        Estrada Engineering
      </p>

      <h1 className="max-w-4xl text-5xl md:text-7xl font-bold tracking-tight leading-tight">
        Seguridad, nube y automatización con visión de ingeniería.
      </h1>

      <p className="mt-6 max-w-2xl text-lg md:text-xl text-gray-300 leading-relaxed">
        Soy Rafael Estrada, IAM & Cloud Security Engineer. Construyo soluciones
        enfocadas en identidad, criptografía, automatización y arquitectura cloud.
      </p>

      <div className="mt-10 flex flex-col sm:flex-row gap-4">
        <Link
          href="/projects"
          className="rounded-full bg-blue-600 px-8 py-3 font-medium hover:bg-blue-500 transition"
        >
          Ver proyectos
        </Link>

        <Link
          href="/contact"
          className="rounded-full border border-gray-600 px-8 py-3 font-medium hover:border-blue-400 hover:text-blue-400 transition"
        >
          Contactarme
        </Link>
      </div>

      {/*
      <div className="mt-14 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm text-gray-400">
        <div className="rounded-2xl border border-gray-800 px-6 py-4">
          IAM & Access Management
        </div>
        <div className="rounded-2xl border border-gray-800 px-6 py-4">
          Google Cloud Security
        </div>
        <div className="rounded-2xl border border-gray-800 px-6 py-4">
          Automation & DevOps
        </div>
      </div>
      */}
    </section>
  );
}