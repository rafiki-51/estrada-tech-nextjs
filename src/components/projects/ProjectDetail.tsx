import Link from "next/link";
import type { Project } from "@/types/project";
import { getCategoryName, getProjectStatus } from "@/lib/project-presentation";
import { getEnabledServicePages } from "@/content/service-pages";
import { ProjectVisual } from "./ProjectVisual";
import { ProjectContactSection } from "./ProjectContactSection";
import { ProjectArchitecture } from "./ProjectArchitecture";
import { ProjectDiagram } from "./ProjectDiagram";
import { ProjectCapabilities } from "./ProjectCapabilities";
import { ProjectTechnologyGroups } from "./ProjectTechnologyGroups";
import { ProjectScope } from "./ProjectScope";
import { ProjectReviewNotice } from "./ProjectReviewNotice";
import styles from "./projects.module.css";

export function ProjectDetail({ project }: { project: Project }) {
  const details = project.details;
  const status = getProjectStatus(project);
  // Related services follow the order of relatedServiceIds; disabled pages are skipped.
  const pages = getEnabledServicePages();
  const services = (project.relatedServiceIds ?? []).flatMap(id => pages.filter(({ service }) => service.id === id));
  const gallery = details?.gallery ?? [];
  return <div className={`corporate-portfolio ${styles.page}`}>
    <ProjectReviewNotice />
    <section className={styles.hero} aria-labelledby="project-title"><div className={styles.shell}>
      <nav aria-label="Ruta de navegación" className={styles.breadcrumb}><ol><li><Link href="/">Inicio</Link></li><li><Link href="/projects">Portafolio</Link></li><li aria-current="page">{project.name}</li></ol></nav>
      <div className={styles.detailHero}>
        <div><p className="eyebrow">{getCategoryName(project.categoryId)}</p><h1 id="project-title">{project.name}</h1>
          {project.subtitle && <p className={styles.subtitle}>{project.subtitle}</p>}
          <p className={styles.lead}>{project.summary}</p>
          {status && <p className={styles.scopeTag}>{status}</p>}
          <Link href="/projects#catalogo" className={styles.link}>Explorar el catálogo completo</Link>
        </div><ProjectVisual visual={project.visual} priority />
      </div>
    </div></section>
    {(details?.context || details?.need || details?.solution) && <div className={`${styles.shell} ${styles.detailText}`}>
      {details.context && <section aria-labelledby="context-title"><h2 id="context-title">Acerca del proyecto</h2><p>{details.context}</p></section>}
      {details.need && <section aria-labelledby="need-title"><h2 id="need-title">Necesidad que aborda</h2><p>{details.need}</p></section>}
      {details.solution && <section aria-labelledby="solution-title"><h2 id="solution-title">La solución</h2><p>{details.solution}</p></section>}
    </div>}
    {(!!details?.modules?.length || !!details?.features?.length) && <section className={styles.section} aria-labelledby="features-title"><div className={styles.shell}>
      <h2 id="features-title">{project.nature === "lab" || project.nature === "academic-simulation" ? "Capacidades técnicas" : "Capacidades del proyecto"}</h2>
      {details.modules?.length ? <ProjectCapabilities modules={details.modules} /> : <ul className={styles.featureList}>{details.features?.map(feature => <li key={feature}>{feature}</li>)}</ul>}
    </div></section>}
    {details?.experience && <section className={styles.section} aria-labelledby="experience-title"><div className={styles.shell}><h2 id="experience-title">Experiencia y funcionamiento</h2><p className={styles.intro}>{details.experience}</p></div></section>}
    {!!gallery.length && <section className={styles.section} aria-labelledby="gallery-title"><div className={styles.shell}><h2 id="gallery-title">Galería del proyecto</h2><div className={styles.gallery}>{gallery.map(image => <ProjectVisual key={image.src} visual={image} />)}</div></div></section>}
    {!!details?.diagrams?.length ? <section className={styles.section} aria-labelledby="architecture-title"><div className={styles.shell}>
      <h2 id="architecture-title">Diseño y arquitectura</h2><div className={styles.diagramGrid}>{details.diagrams.map(diagram => <ProjectDiagram key={diagram.id} diagram={diagram} />)}</div>
    </div></section> : details?.architecture && <section className={styles.section} aria-labelledby="architecture-title"><div className={styles.shell}><h2 id="architecture-title">Arquitectura tecnológica</h2><p className={styles.intro}>{details.architecture.description}</p>{details.architectureFlow && <ProjectArchitecture steps={details.architectureFlow} />}{details.architecture.diagram && <ProjectVisual visual={details.architecture.diagram} />}</div></section>}
    {(!!details?.technologyGroups?.length || !!details?.stack?.length) && <section className={styles.stackSection} aria-labelledby="stack-title"><div className={styles.shell}><h2 id="stack-title">Tecnologías y conceptos</h2>
      {details.technologyGroups?.length ? <ProjectTechnologyGroups groups={details.technologyGroups} /> : <ul className={styles.tags}>{details.stack?.map(tech => <li key={tech}>{tech}</li>)}</ul>}
    </div></section>}
    {details?.value && <section className={styles.section} aria-labelledby="value-title"><div className={styles.shell}><h2 id="value-title">Valor y propósito</h2><p className={styles.intro}>{details.value}</p></div></section>}
    <ProjectScope project={project} />
    {!!services.length && <section className={styles.section} aria-labelledby="related-title"><div className={styles.shell}><h2 id="related-title">Servicios relacionados</h2>
      {project.id === "roomies" && <p className={styles.intro}>La relación con Soluciones cloud corresponde a la integración de Firebase Authentication y Cloud Firestore como servicios administrados.</p>}
      <ul className={styles.related} data-related-services="">{services.map(({ service }) => <li key={service.id}><Link href={`/services/${service.slug}`} className={styles.link}>{service.spanishName}</Link></li>)}</ul>
    </div></section>}
    <ProjectContactSection />
  </div>;
}
