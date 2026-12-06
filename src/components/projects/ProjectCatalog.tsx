"use client";
import { useId, useState } from "react";
import type { ProjectCardData, ProjectCategory } from "@/types/project";
import { filterProjectCards } from "@/lib/project-filter";
import { ProjectCard } from "./ProjectCard";
import styles from "./projects.module.css";
export function ProjectCatalog({ projects, categories }: { projects: readonly ProjectCardData[]; categories: readonly ProjectCategory[] }) {
  const [category, setCategory] = useState<ProjectCategory["id"] | "all">("all");
  const resultsId = useId();
  const filtered = filterProjectCards(projects, category);
  return <div>
    <div className={styles.filters} role="group" aria-label="Filtrar proyectos por categoría">
      {[{ id: "all" as const, name: "Todos" }, ...categories].map(item => <button key={item.id} type="button" aria-pressed={category === item.id} aria-controls={resultsId} onClick={() => setCategory(item.id)}>{item.name}</button>)}
    </div>
    <p className={styles.resultCount} role="status" aria-live="polite" aria-atomic="true">{filtered.length} {filtered.length === 1 ? "proyecto" : "proyectos"}{category !== "all" ? ` en ${categories.find(item => item.id === category)?.name}` : " en el catálogo"}</p>
    <div id={resultsId} className={styles.grid}>{filtered.map(project => <ProjectCard key={project.id} project={project} />)}</div>
    {filtered.length === 0 && <p>No hay proyectos publicados en esta categoría.</p>}
  </div>;
}
