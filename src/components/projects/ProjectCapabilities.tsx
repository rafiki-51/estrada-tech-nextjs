import type { ProjectDetails } from "@/types/project";
import { ServiceIcon } from "@/components/ServiceIcon";
import styles from "./projects.module.css";

export function ProjectCapabilities({ modules }: { modules: NonNullable<ProjectDetails["modules"]> }) {
  return <div className={styles.moduleGrid}>{modules.map(item =>
    <article key={item.id} className={styles.moduleCard}>
      <ServiceIcon name={item.icon} />
      <h3>{item.title}</h3><p>{item.description}</p>
    </article>
  )}</div>;
}
