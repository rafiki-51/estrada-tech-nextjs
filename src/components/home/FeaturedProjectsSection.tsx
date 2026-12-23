import Link from "next/link";
import { getFeaturedProjects, toProjectCard } from "@/lib/projects";
import { ProjectCard } from "@/components/projects/ProjectCard";
import { featuredProjectsLead } from "@/components/projects/FeaturedProjects";
import { ProjectReviewNotice } from "@/components/projects/ProjectReviewNotice";
import styles from "@/components/projects/projects.module.css";
export function FeaturedProjectsSection() {
  const featured = getFeaturedProjects("home");
  if (!featured.length) return null;
  // A single featured project spans the container as a horizontal card; two or more keep the grid.
  const single = featured.length === 1;
  return <section className="section-space projects-section"><ProjectReviewNotice /><div className="section-shell"><div className="section-heading split-heading"><div><p className="eyebrow">INGENIERÍA EN PRÁCTICA</p><h2>Ideas que toman<br /><span>forma en software.</span></h2></div><div><p>{featuredProjectsLead}</p><Link href="/projects" className="text-link">Explorar todos los proyectos</Link></div></div><div className={single ? styles.singleGrid : "featured-grid"} data-featured-layout={single ? "single" : "grid"}>{featured.map(project => <ProjectCard key={project.id} project={toProjectCard(project)} wide={single} />)}</div></div></section>;
}
