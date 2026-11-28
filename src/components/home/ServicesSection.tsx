import { services } from "@/content/services";
import { ServiceCard } from "./ServiceCard";

export function ServicesSection() {
  return (
    <section id="soluciones" className="section-space services-section" aria-labelledby="services-title">
      <div className="section-shell">
        <div className="section-heading split-heading">
          <div><p className="eyebrow">SOLUCIONES PARA TU NEGOCIO</p><h2 id="services-title">Distintos retos.<br /><span>Una visión integral.</span></h2></div>
          <p>Seis áreas conectadas para analizar tus necesidades y dar forma al siguiente paso de tu empresa.</p>
        </div>
        <div className="services-grid">{services.filter(service => service.published).sort((a, b) => a.order - b.order).map(service => <ServiceCard key={service.id} service={service} />)}</div>
        <p className="service-note">Cada proyecto comienza con una evaluación de tus necesidades para definir el alcance, la viabilidad y la propuesta de trabajo.</p>
      </div>
    </section>
  );
}
