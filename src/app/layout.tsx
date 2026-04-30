import "./globals.css";
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Rafael Estrada | IAM, Cloud Security & Software Development",
  description:
    "Portafolio profesional de Rafael Estrada: IAM, cloud security, Google Cloud, automatización, desarrollo web, bases de datos y proyectos de software.",
  keywords: [
    "Rafael Estrada",
    "IAM",
    "Identity and Access Management",
    "Cloud Security",
    "Google Cloud",
    "Google Cloud KMS",
    "Software Development",
    "Next.js",
    "React",
    "Automation",
    "Costa Rica",
  ],
  authors: [{ name: "Rafael Estrada" }],
  creator: "Rafael Estrada",
  openGraph: {
    title: "Rafael Estrada | IAM, Cloud Security & Software Development",
    description:
      "Portafolio profesional de Rafael Estrada: IAM, cloud security, Google Cloud, automatización y desarrollo de software.",
    url: "https://estradatechsolutions.com",
    siteName: "Estrada Engineering",
    locale: "es_CR",
    type: "website",
    images: [
      {
        url: "https://estradatechsolutions.com/og-image.png",
        width: 1200,
        height: 630,
        alt: "Rafael Estrada - IAM & Cloud Security Engineer",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Rafael Estrada | IAM, Cloud Security & Software Development",
    description:
      "Portafolio profesional de Rafael Estrada: IAM, cloud security, Google Cloud, automatización y desarrollo de software.",
    images: ["https://estradatechsolutions.com/og-image.png"],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body className="bg-gray-900 text-white">
        <header className="w-full border-b border-gray-700 px-4 py-4">
          <nav className="max-w-6xl mx-auto flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            {/* LOGO */}
            <Link href="/" className="flex justify-center md:justify-start">
              <div className="bg-gray-800/60 p-2 rounded-lg backdrop-blur-sm">
                <Image
                  src="/logo-new.png"
                  alt="Estrada Engineering"
                  width={160}
                  height={160}
                  className="h-9 w-auto md:h-10"
                  priority
                />
              </div>
            </Link>

            {/* NAV */}
            <div className="flex flex-wrap items-center justify-center gap-4 text-sm font-medium md:flex-nowrap md:gap-6">
              <Link href="/" className="hover:text-blue-400 transition">
                Inicio
              </Link>

              <Link href="/about" className="hover:text-blue-400 transition">
                Sobre mí
              </Link>

              <Link href="/projects" className="hover:text-blue-400 transition">
                Proyectos
              </Link>

              <Link href="/blog" className="hover:text-blue-400 transition">
                Blog
              </Link>

              <Link href="/contact" className="hover:text-blue-400 transition">
                Contacto
              </Link>

              <Link
                href="/en-profile"
                className="rounded-full border border-blue-400 px-3 py-1 text-blue-400 hover:bg-blue-400 hover:text-white transition"
              >
                EN
              </Link>
            </div>
          </nav>
        </header>

        <main className="max-w-6xl mx-auto p-6">{children}</main>

        <footer className="w-full p-4 border-t border-gray-700 text-center text-sm text-gray-400">
          © {new Date().getFullYear()} Estrada Engineering
        </footer>
      </body>
    </html>
  );
}
