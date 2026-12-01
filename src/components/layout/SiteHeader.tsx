import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="header-inner">
        <Link href="/" className="brand" aria-label="Estrada Engineering, inicio">
          <span className="brand-symbol" aria-hidden="true">E<span>.</span></span>
          <span>ESTRADA<small>ENGINEERING</small></span>
        </Link>
        <nav aria-label="Navegación principal" className="site-nav">
          <Link href="/#soluciones">Soluciones</Link>
          <Link href="/about">Nosotros</Link>
          <Link href="/#metodologia">Cómo trabajamos</Link>
          <Link href="/projects">Proyectos</Link>
          <Link href="/contact">Contacto</Link>
        </nav>
        <Link href="/#conversemos" className="button button-primary header-cta">
          <span className="header-cta-desktop">Hablemos de tu proyecto</span>
          <span className="header-cta-compact">Conversemos</span>
        </Link>
      </div>
    </header>
  );
}
