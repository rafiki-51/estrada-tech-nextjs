import "./globals.css";
import Link from "next/link";
import Image from "next/image";

export const metadata = {
  title: "Estrada Engineering",
  description: "IAM • Cloud Security • Automation",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body className="bg-gray-900 text-white">
        <header className="w-full p-4 border-b border-gray-700">
          <nav className="max-w-6xl mx-auto flex justify-between items-center">
            {/* LOGO */}
            <Link href="/" className="flex items-center">
              <div className="bg-gray-800/60 p-2 rounded-lg backdrop-blur-sm">
                <Image
                  src="/logo-new.png"
                  alt="Estrada Engineering"
                  width={160}
                  height={160}
                  className="h-10 w-auto"
                  priority
                />
              </div>
            </Link>

            {/* NAV */}
            <div className="flex items-center space-x-6 text-sm font-medium">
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