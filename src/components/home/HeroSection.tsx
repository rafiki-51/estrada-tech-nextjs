import Link from "next/link";
import { HeroGraphic } from "./HeroGraphic";

export function HeroSection() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="section-shell hero-grid">
        <div className="hero-copy">
          <p className="eyebrow">ESTRADA ENGINEERING / SOLUCIONES TECNOLÓGICAS</p>
          <h1 id="hero-title">Transformamos desafíos empresariales en <span>soluciones tecnológicas.</span></h1>
          <p className="hero-description">Ingeniería de software, infraestructura cloud, inteligencia artificial, automatización y seguridad al servicio de tu negocio.</p>
          <p className="hero-support">Cada proyecto comienza por entender tu negocio y definir un alcance claro.</p>
          <div className="button-row">
            <Link href="#conversemos" className="button button-primary">Hablemos de tu proyecto</Link>
            <Link href="#soluciones" className="button button-secondary">Explorar soluciones</Link>
          </div>
        </div>
        <HeroGraphic />
      </div>
    </section>
  );
}
