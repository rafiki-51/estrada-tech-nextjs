import type { ServiceIcon, Service } from "./service";
export type CommercialIconName = "custom" | "browser" | "cart" | "mobile" | "enterprise" | "saas" | "plug" | "refresh" | "maintenance" | "search" | "design" | "build" | "delivery" | "cloud-architecture" | "cloud-migration" | "server" | "containers" | "pipeline" | "database" | "cost-performance" | "recovery" | "ai-assistant" | "ai-agent" | "document-scan" | "knowledge" | "data-insight" | "ai-control" | "identity-access" | "cloud-shield" | "key-management" | "certificate" | "application-shield" | "security-review" | "vulnerability" | "zero-trust" | "governance" | "document-folder" | "business-dashboard" | "customer-journey" | "sales-channels" | "people-adoption" | "roadmap" | "alternatives" | "feasibility" | "investment" | "vendor-review" | "advisory";
export type ExampleGraphicName = "workflow" | "exchange" | "work-order" | "cloud-transition" | "cloud-delivery" | "cloud-continuity" | "ai-knowledge" | "ai-documents" | "ai-actions" | "security-identities" | "security-cloud" | "security-assessment" | "digital-commerce" | "digital-administration" | "digital-indicators" | "consulting-options" | "consulting-roadmap" | "consulting-review";
export type CommercialItem = { id: string; title: string; description: string; scope: string; icon: CommercialIconName; capabilityStatus: Service["capabilityStatus"] };
export type ServicePageContent = {
  serviceId: string;
  hero: { graphic: "software" | "cloud" | "ai" | "security" | "transformation" | "consulting"; title: string; highlight?: string; description: string; primaryLabel: string; secondaryLabel: string };
  needsIntro: string;
  catalogHeading: { title: string; accent: string; description: string; examplesLabel: string };
  needs: { title: string; description: string }[];
  examplesIntro: string;
  exampleLabel: string;
  catalog: CommercialItem[];
  examples: { title: string; need: string; solution: string; benefit: string; graphic?: ExampleGraphicName }[];
  criteria: { title: string; description: string; icon: ServiceIcon }[];
  process: { title: string; description: string; icon: CommercialIconName }[];
  contact: { title: string; description: string; actionLabel: string };
  seo: { title: string; description: string };
};
