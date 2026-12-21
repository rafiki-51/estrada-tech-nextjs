import Link from "next/link";
import { SiteNav } from "./SiteNav";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="header-inner">
        <Link href="/" className="brand" aria-label="Estrada Engineering, inicio">
          <span className="brand-symbol" aria-hidden="true">E<span>.</span></span>
          <span>ESTRADA<small>ENGINEERING</small></span>
        </Link>
        <SiteNav />
        <Link href="/contact" className="button button-primary header-cta">
          <span className="header-cta-desktop">Hablemos de tu proyecto</span>
          <span className="header-cta-compact">Conversemos</span>
        </Link>
      </div>
    </header>
  );
}
