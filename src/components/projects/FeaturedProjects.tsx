import type { ProjectCardData } from "@/types/project";
import { ProjectCard } from "./ProjectCard";
import styles from "./projects.module.css";
export const featuredProjectsLead = "Un caso real de cómo diseñamos infraestructura segura en la nube, con identidades de mínimo privilegio y controles automáticos.";
export function FeaturedProjects({ projects }: { projects: readonly ProjectCardData[] }) {
  if (!projects.length) return null;
  // A single featured project spans the container as a horizontal card; two or more keep the grid.
  const single = projects.length === 1;
  return <section className={`${styles.section} ${styles.featuredSection}`} aria-labelledby="featured-projects-title"><div className={styles.shell}><div className={styles.heading}><div><p className="eyebrow">PROYECTOS DESTACADOS</p><h2 id="featured-projects-title">Caso destacado.<br /><span>Ingeniería en práctica.</span></h2></div><p>{featuredProjectsLead}</p></div><div className={single ? styles.singleGrid : styles.grid} data-featured-layout={single ? "single" : "grid"}>{projects.map(project => <ProjectCard key={project.id} project={project} featured wide={single} />)}</div></div></section>;
}
