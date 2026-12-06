import { projectCategories } from "@/content/project-categories";
import type { ProjectCardData } from "@/types/project";
export function getCategoryName(id: ProjectCardData["categoryId"]) { return projectCategories.find(category => category.id === id)?.name ?? id; }
export function getProjectStatus(project: Pick<ProjectCardData, "nature" | "maturity">) {
  const nature = project.nature ? { "own-product": "Producto propio", academic: "Proyecto académico", prototype: "Prototipo", lab: "Laboratorio tecnológico", "academic-simulation": "Simulación académica", "personal-prototype": "Prototipo personal" }[project.nature] : undefined;
  const maturity = project.maturity ? { "in-development": "En desarrollo", completed: "Finalizado", "in-operation": "En operación" }[project.maturity] : undefined;
  return [nature, maturity].filter(Boolean).join(" · ");
}
