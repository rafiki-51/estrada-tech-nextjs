import type { ProjectCardData, ProjectCategoryId } from "@/types/project";
export function filterProjectCards(projects: readonly ProjectCardData[], category: ProjectCategoryId | "all") {
  return category === "all" ? projects : projects.filter(project => project.categoryId === category);
}
