export type ProjectCategoryId = "digital-products" | "process-digitalization" | "technology-engineering" | "corporate-web" | "business-management" | "specialized-solutions" | "engineering-innovation";
export type ProjectGraphicName = "pet-commerce" | "animal-health" | "events" | "shared-list" | "education" | "invoices" | "music" | "gym" | "rental" | "comparison" | "corporate" | "grooming" | "payroll" | "library" | "tasks" | "transport" | "interactive" | "cloud-lab" | "containers-lab" | "api-lab" | "network" | "data";
export type ProjectVisual =
  | { kind: "illustration"; graphic: ProjectGraphicName; tone: "blue" | "teal" | "violet" | "slate" }
  | { kind: "image"; src: string; alt: string; width: number; height: number; caption?: string };
export type ProjectDetails = {
  modules?: readonly { id: string; title: string; description: string; icon: "code" | "cloud" | "automation" | "shield" | "flow" | "compass" }[];
  technologyGroups?: readonly { title: string; items: readonly string[] }[];
  diagrams?: readonly ProjectDiagramData[];
  experience?: string;
  value?: string;
  scope?: string;
  architectureFlow?: readonly { title: string; description: string }[];
  context?: string;
  need?: string;
  solution?: string;
  features?: readonly string[];
  gallery?: readonly Extract<ProjectVisual, { kind: "image" }>[];
  architecture?: { description: string; diagram?: ProjectVisual };
  stack?: readonly string[];
};
export type ProjectDiagramData = {
  id: string;
  kind: "functional" | "logical" | "network" | "dimensional" | "build" | "deployment" | "kubernetes";
  title: string;
  description: string;
  width: number;
  height: number;
  nodes: readonly { id: string; label: string; x: number; y: number }[];
  edges: readonly { from: string; to: string; label?: string; control?: boolean }[];
};
export type Project = {
  id: string;
  slug: string;
  name: string;
  subtitle?: string;
  capabilities?: readonly string[];
  selection?: "featured" | "complementary" | "excluded";
  editorialStatus?: "prepared" | "reviewed";
  statusDescription?: string;
  categoryId: ProjectCategoryId;
  area: string;
  summary: string;
  publication: "draft" | "published";
  nature?: "own-product" | "academic" | "prototype" | "lab" | "academic-simulation" | "personal-prototype";
  maturity?: "in-development" | "completed" | "in-operation";
  verifiedAt?: string;
  featuredIn?: { portfolio?: number; home?: number };
  visual: ProjectVisual;
  relatedServiceIds?: readonly ("software" | "cloud" | "ai" | "security" | "transformation" | "consulting")[];
  details?: ProjectDetails;
  seo?: { title?: string; description?: string };
};
export type ProjectCardData = Pick<Project, "id" | "slug" | "name" | "categoryId" | "area" | "summary" | "nature" | "maturity" | "visual" | "capabilities" | "statusDescription">;
export type ProjectCategory = { id: ProjectCategoryId; name: string; description: string };
