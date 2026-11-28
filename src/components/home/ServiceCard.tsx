import { serviceInquiry } from "@/content/services";
import { ServiceIcon } from "@/components/ServiceIcon";
import type { Service } from "@/types/service";

export function ServiceCard({ service }: { service: Service }) {
  return (
    <article className="service-card">
      <div className="service-icon"><ServiceIcon name={service.icon} /></div>
      <h3>{service.name}</h3>
      <p>{service.summary}</p>
      <a href={serviceInquiry(service.name)} className="text-link" aria-label={`Consultar solución: ${service.name}`}>Consultar solución</a>
    </article>
  );
}
