import type { ProjectDetails } from "@/types/project";
import styles from "./projects.module.css";

export function ProjectTechnologyGroups({ groups }: { groups: NonNullable<ProjectDetails["technologyGroups"]> }) {
  return <div className={styles.technologyGroups}>{groups.map(group =>
    <div key={group.title}><h3>{group.title}</h3><ul className={styles.tags}>{group.items.map(item => <li key={item}>{item}</li>)}</ul></div>
  )}</div>;
}
