import type { Project } from "@/types/project";
import styles from "./projects.module.css";
export function ProjectScope({ project }: { project: Project }) {
  if (!project.details?.scope) return null;
  return <section className={styles.section} aria-labelledby="scope-title"><div className={styles.shell}><h2 id="scope-title">Naturaleza, alcance y estado</h2><p className={styles.intro}>{project.details.scope}</p></div></section>;
}
