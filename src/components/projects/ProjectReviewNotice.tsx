import { isLocalProjectReview } from "@/lib/projects";
import styles from "./projects.module.css";
export function ProjectReviewNotice() {
  if (!isLocalProjectReview()) return null;
  return <aside className={`${styles.shell} ${styles.reviewNotice}`} aria-label="Revisión local">Revisión local de contenido · Las nueve fichas son candidatas sin autorización de publicación definitiva. Vista disponible solo en desarrollo fuera de Vercel.</aside>;
}
