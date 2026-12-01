import { services } from "@/content/services";
import { technologyConsulting } from "./technology-consulting";
import { digitalTransformation } from "./digital-transformation";
import { cybersecurity } from "./cybersecurity";
import { aiAutomation } from "./ai-automation";
import { cloudSolutions } from "./cloud-solutions";
import { softwareEngineering } from "./software-engineering";
import type { ServicePageContent } from "@/types/service-page";

const pageContent: readonly ServicePageContent[] = [softwareEngineering, cloudSolutions, aiAutomation, cybersecurity, digitalTransformation, technologyConsulting];

// Route generation, metadata and landing links use the same availability rule.
export function getServicePage(slug: string) {
  const service = services.find(item => item.slug === slug && item.published && item.detailPageEnabled);
  if (!service) return undefined;
  const content = pageContent.find(item => item.serviceId === service.id);
  return content ? { service, content } : undefined;
}

export function getEnabledServicePages() {
  return services.flatMap(service => {
    const page = getServicePage(service.slug);
    return page ? [page] : [];
  });
}
