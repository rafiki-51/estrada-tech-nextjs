import "server-only";
import { projects } from "@/content/projects";
import type { Project, ProjectCardData } from "@/types/project";
// Next replaces NODE_ENV for production builds. Vercel can never enable review.
export function isLocalProjectReview() {
  return process.env.NODE_ENV === "development" && !process.env.VERCEL && !process.env.VERCEL_ENV;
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
  const { id, slug, name, categoryId, area, summary, nature, maturity, visual, subtitle, capabilities, statusDescription } = project;
  return { id, slug, name, categoryId, area, summary, nature, maturity, visual, subtitle, capabilities, statusDescription };
}
