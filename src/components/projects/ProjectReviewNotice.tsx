import { isLocalProjectReview } from "@/lib/projects";
import styles from "./projects.module.css";
export function ProjectReviewNotice() {
  if (!isLocalProjectReview()) return null;
  return <aside className={`${styles.shell} ${styles.reviewNotice}`} aria-label="Revisión local">Revisión local de contenido · Se muestran las nueve fichas: las aprobadas para publicación y las candidatas en preparación, que no se publican. Vista disponible solo en desarrollo fuera de Vercel.</aside>;
}
