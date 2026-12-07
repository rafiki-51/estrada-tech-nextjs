import { contactHref } from "@/lib/contact/navigation";
import Link from "next/link";
import type { ServicePageContent } from "@/types/service-page";
import styles from "./services.module.css";
export function ServiceContactSection({ contact, serviceSlug }: { serviceSlug: string; contact: ServicePageContent["contact"] }) {
  return <section className={styles.section} aria-labelledby="service-contact-title"><div className={styles.shell}><div className={styles.contact}><div><p className="eyebrow">EL SIGUIENTE PASO</p><h2 id="service-contact-title">{contact.title}</h2><p>{contact.description}</p></div><Link href={contactHref({ service: serviceSlug, source: "service" })} className="button button-primary">{contact.actionLabel}</Link></div></div></section>;
}
