import Link from "next/link";
import type { ProjectCardData } from "@/types/project";
import { getCategoryName, getProjectStatus } from "@/lib/project-presentation";
import { ProjectVisual } from "./ProjectVisual";
import styles from "./projects.module.css";
// "wide" is the single-featured layout: visual on the left, content on the right (stacked on mobile).
// The subtitle belongs to the detail page only; cards never show it.
export function ProjectCard({ project, featured = false, wide = false }: { project: ProjectCardData; featured?: boolean; wide?: boolean }) {
  const status = getProjectStatus(project);
  return <article className={[styles.card, featured ? styles.featuredCard : "", wide ? styles.wideCard : ""].filter(Boolean).join(" ")} data-card-layout={wide ? "wide" : "standard"}>
    <ProjectVisual visual={project.visual} />
    <div className={styles.cardCopy}><p className={styles.category}>{getCategoryName(project.categoryId)}</p><h3>{project.name}</h3><p>{project.summary}</p>{!!project.capabilities?.length && <ul className={styles.capabilities}>{project.capabilities.map(item => <li key={item}>{item}</li>)}</ul>}{(project.statusDescription || status) && <p className={styles.status}>{project.statusDescription || status}</p>}<Link href={`/projects/${project.slug}`} className={styles.link} aria-label={`Explorar proyecto: ${project.name}`}>Explorar proyecto</Link></div>
  </article>;
}
