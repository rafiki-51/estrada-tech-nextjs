import { getVisibleProjects, getFeaturedProjects, toProjectCard } from "@/lib/projects";
import { projectCategories } from "@/content/project-categories";
import { PortfolioHero } from "./PortfolioHero";
import { FeaturedProjects } from "./FeaturedProjects";
import { ProjectCatalog } from "./ProjectCatalog";
import { ProjectContactSection } from "./ProjectContactSection";
import { ProjectReviewNotice } from "./ProjectReviewNotice";
import styles from "./projects.module.css";
export function PortfolioPage() {
  return <div className={`corporate-portfolio ${styles.page}`}><PortfolioHero /><ProjectReviewNotice /><FeaturedProjects projects={getFeaturedProjects("portfolio").map(toProjectCard)} /><section id="catalogo" className={styles.section} aria-labelledby="catalog-title"><div className={styles.shell}><p className="eyebrow">CATÁLOGO COMPLETO</p><h2 id="catalog-title">Explorá por necesidad.<br /><span>Descubrí las posibilidades.</span></h2><p className={styles.intro}>Aplicaciones para distintos sectores, sistemas de gestión y exploraciones tecnológicas en un mismo portafolio.</p>{!getVisibleProjects().length && <p className={styles.intro}>Estamos preparando nuestros casos de estudio. Conversemos sobre las necesidades de tu empresa.</p>}{!!getVisibleProjects().length && <ProjectCatalog projects={getVisibleProjects().map(toProjectCard)} categories={projectCategories.filter(category => getVisibleProjects().some(project => project.categoryId === category.id))} />}</div></section><ProjectContactSection /></div>;
}
