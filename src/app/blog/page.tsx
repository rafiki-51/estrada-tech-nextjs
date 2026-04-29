import Link from "next/link";

const posts = [
  {
    title: "Cómo estoy construyendo mi marca personal como ingeniero cloud",
    slug: "marca-personal-ingeniero-cloud",
    date: "2026",
    category: "Career / Cloud",
    description:
      "Reflexiones sobre crecimiento profesional, aprendizaje continuo y construcción de una presencia técnica sólida.",
  },
  {
    title: "IAM explicado simple: identidad, accesos y privilegios",
    slug: "iam-explicado-simple",
    date: "2026",
    category: "IAM",
    description:
      "Una explicación clara sobre qué es IAM, por qué importa y cómo se aplica en entornos empresariales.",
  },
  {
    title: "Google Cloud KMS: conceptos clave para empezar",
    slug: "google-cloud-kms-conceptos-clave",
    date: "2026",
    category: "Cloud Security",
    description:
      "Introducción práctica a llaves criptográficas, key rings, permisos y buenas prácticas en GCP.",
  },
  {
    title: "Automatización: cuando un script empieza a convertirse en producto",
    slug: "automatizacion-script-a-producto",
    date: "2026",
    category: "Automation",
    description:
      "Cómo pequeñas herramientas internas pueden reducir trabajo manual y convertirse en soluciones de valor.",
  },
];

export default function BlogPage() {
  return (
    <section className="py-20">
      <p className="mb-4 text-sm font-semibold uppercase tracking-[0.3em] text-blue-400">
        Blog
      </p>

      <h1 className="max-w-4xl text-4xl md:text-6xl font-bold tracking-tight mb-6">
        Ideas sobre IAM, cloud security, automatización y carrera técnica.
      </h1>

      <p className="max-w-3xl text-gray-300 text-lg mb-12">
        Este blog será mi espacio para documentar aprendizajes, explicar
        conceptos técnicos y compartir reflexiones sobre ingeniería moderna.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {posts.map((post) => (
          <Link key={post.slug} href={`/blog/${post.slug}`}>
            <article className="h-full rounded-3xl border border-gray-800 bg-gray-900/60 p-6 hover:border-blue-500/60 hover:bg-gray-900 transition cursor-pointer">
              <div className="flex justify-between gap-4 mb-4 text-sm text-gray-400">
                <span className="text-blue-400">{post.category}</span>
                <span>{post.date}</span>
              </div>

              <h2 className="text-2xl font-bold mb-3">{post.title}</h2>

              <p className="text-gray-400 leading-relaxed">
                {post.description}
              </p>

              <p className="mt-6 text-sm font-medium text-blue-400">
                Leer artículo →
              </p>
            </article>
          </Link>
        ))}
      </div>
    </section>
  );
}