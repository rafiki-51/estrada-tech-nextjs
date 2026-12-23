import { contactHref } from "@/lib/contact/navigation";
import Link from "next/link";
import styles from "./projects.module.css";
export function ProjectContactSection() {
  return <section className={styles.section} aria-labelledby="project-contact-title"><div className={styles.shell}><div className={styles.contact}><div><p className="eyebrow">CONVERSEMOS</p><h2 id="project-contact-title">¿Tienes un proyecto en mente?</h2><p>Conversemos sobre las necesidades de tu empresa y la solución tecnológica que quieres explorar.</p></div><Link href={contactHref({ source: "portfolio" })} className="button button-primary">Hablemos de tu proyecto</Link></div></div></section>;
}
