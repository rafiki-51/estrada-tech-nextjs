import Link from "next/link";
import { serviceInquiry } from "@/content/services";
import { getServicePage } from "@/content/service-pages";
import { ServiceIcon } from "@/components/ServiceIcon";
import type { Service } from "@/types/service";

export function ServiceCard({ service }: { service: Service }) {
  const detail = getServicePage(service.slug);
  return (
    <article className="service-card">
      <div className="service-icon"><ServiceIcon name={service.icon} /></div>
      <h3>{service.spanishName}</h3>
      <p>{service.summary}</p>
      {detail ? (
        <Link href={`/services/${service.slug}`} className="text-link" aria-label={`Explorar servicios de ${service.spanishName}`}>Explorar servicios</Link>
      ) : (
        <a href={serviceInquiry(service.spanishName)} className="text-link" aria-label={`Consultar solución: ${service.spanishName}`}>Consultar solución</a>
      )}
    </article>
  );
}
