import "server-only";
import { projects } from "@build/content";
import { appConfig } from "@/lib/app-config";
import type { Project, ProjectCardData } from "@/types/project";
// Kept as a compatibility name for existing presentation components.
export function isLocalProjectReview() {
  return appConfig.profile === "review";
}
export function getPublishedProjects() {
  return projects.filter(project => project.publication === "published" && project.selection !== "excluded");
}
export function getVisibleProjects() {
  return isLocalProjectReview() ? projects.filter(project => project.selection !== "excluded") : getPublishedProjects();
}
export function getProject(slug: string) { return getVisibleProjects().find(project => project.slug === slug); }
export function getFeaturedProjects(location: "portfolio" | "home") {
  return getVisibleProjects().filter(project => project.featuredIn?.[location] !== undefined).sort((a, b) => a.featuredIn![location]! - b.featuredIn![location]!);
}
export function toProjectCard(project: Project): ProjectCardData {
  // Cards never show the subtitle, so it is not sent to them (nor to the client catalog).
  const { id, slug, name, categoryId, area, summary, nature, maturity, visual, capabilities, statusDescription } = project;
  return { id, slug, name, categoryId, area, summary, nature, maturity, visual, capabilities, statusDescription };
}
