import Link from "next/link";
import { getFeaturedProjects, toProjectCard } from "@/lib/projects";
import { ProjectCard } from "@/components/projects/ProjectCard";
import { ProjectReviewNotice } from "@/components/projects/ProjectReviewNotice";
export function FeaturedProjectsSection() {
  if (!getFeaturedProjects("home").length) return null;
  return <section className="section-space projects-section"><ProjectReviewNotice /><div className="section-shell"><div className="section-heading split-heading"><div><p className="eyebrow">INGENIERÍA EN PRÁCTICA</p><h2>Ideas que toman<br /><span>forma en software.</span></h2></div><div><p>Una selección de proyectos que refleja nuestra capacidad para desarrollar plataformas digitales, transformar procesos y construir soluciones web corporativas.</p><Link href="/projects" className="text-link">Explorar todos los proyectos</Link></div></div><div className="featured-grid">{getFeaturedProjects("home").map(project => <ProjectCard key={project.id} project={toProjectCard(project)} />)}</div></div></section>;
}
