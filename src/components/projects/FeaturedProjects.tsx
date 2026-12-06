import type { ProjectCardData } from "@/types/project";
import { ProjectCard } from "./ProjectCard";
import styles from "./projects.module.css";
export function FeaturedProjects({ projects }: { projects: readonly ProjectCardData[] }) {
  if (!projects.length) return null;
  return <section className={`${styles.section} ${styles.featuredSection}`} aria-labelledby="featured-projects-title"><div className={styles.shell}><div className={styles.heading}><div><p className="eyebrow">PROYECTOS DESTACADOS</p><h2 id="featured-projects-title">Distintas aplicaciones.<br /><span>Ingeniería en práctica.</span></h2></div><p>Una selección de proyectos que refleja nuestra capacidad para desarrollar plataformas digitales, transformar procesos y construir soluciones web corporativas.</p></div><div className={styles.grid}>{projects.map(project => <ProjectCard key={project.id} project={project} featured />)}</div></div></section>;
}
