import Link from "next/link";
import { ServiceIcon } from "@/components/ServiceIcon";
import type { ServiceIcon as IconName } from "@/types/service";
const projects: {
    slug: string;
    title: string;
    status: string;
    category: string;
    text: string;
    icon: IconName;
}[] = [
    { slug: "pethealth", title: "PetHealth Record", status: "Proyecto de portafolio", category: "SOFTWARE / ARQUITECTURA", text: "Gestión digital de historiales médicos de mascotas, con usuarios, registros clínicos y una arquitectura modular.", icon: "code" },
    { slug: "amipet", title: "Amipet", status: "MVP en desarrollo", category: "E-COMMERCE / WEB", text: "Una propuesta de comercio electrónico para mascotas, con catálogo de productos y enfoque en delivery local.", icon: "cloud" },
    { slug: "product-comparator", title: "Product Comparator", status: "Prototipo", category: "FRONTEND / EXPERIENCIA DE USUARIO", text: "Exploración de una experiencia para buscar productos y comparar opciones, precios y tiendas.", icon: "flow" },
];
export function FeaturedProjectsSection() { return <section className="section-space projects-section"><div className="section-shell"><div className="section-heading split-heading"><div><p className="eyebrow">INGENIERÍA EN PRÁCTICA</p><h2>Ideas que toman<br /><span>forma en software.</span></h2></div><div><p>Proyectos personales y técnicos del portafolio. Una mirada al enfoque de desarrollo, sin presentarlos como implementaciones para clientes.</p><Link href="/projects" className="text-link">Explorar todos los proyectos</Link></div></div><div className="featured-grid">{projects.map(project => <article key={project.slug} className="featured-card"><div className={`project-visual project-${project.slug}`} aria-hidden="true"><ServiceIcon name={project.icon}/><span>{project.category}</span><div className="project-lines"><i /><i /><i /></div></div><div className="project-copy"><span className="project-status">{project.status}</span><h3>{project.title}</h3><p>{project.text}</p><Link className="text-link" href={`/projects/${project.slug}`}>Ver proyecto</Link></div></article>)}</div></div></section>; }
