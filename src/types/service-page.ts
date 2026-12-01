import type { ServiceIcon, Service } from "./service";
export type CommercialIconName = "custom" | "browser" | "cart" | "mobile" | "enterprise" | "saas" | "plug" | "refresh" | "maintenance" | "search" | "design" | "build" | "delivery" | "cloud-architecture" | "cloud-migration" | "server" | "containers" | "pipeline" | "database" | "cost-performance" | "recovery" | "ai-assistant" | "ai-agent" | "document-scan" | "knowledge" | "data-insight" | "ai-control";
export type ExampleGraphicName = "workflow" | "exchange" | "work-order" | "cloud-transition" | "cloud-delivery" | "cloud-continuity" | "ai-knowledge" | "ai-documents" | "ai-actions";
export type CommercialItem = { id: string; title: string; description: string; scope: string; icon: CommercialIconName; capabilityStatus: Service["capabilityStatus"] };
export type ServicePageContent = {
  serviceId: string;
  hero: { graphic: "software" | "cloud" | "ai"; title: string; highlight?: string; description: string; primaryLabel: string; secondaryLabel: string };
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
