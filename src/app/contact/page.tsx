import type { Metadata } from "next";
import { Suspense } from "react";
import { openGraphImages, pageAlternates, siteUrl, twitterImages } from "@/lib/site-metadata";
import { ContactHero } from "@/components/contact/ContactHero";
import { ContactChannels } from "@/components/contact/ContactChannels";
import { ContactNextSteps } from "@/components/contact/ContactNextSteps";
import { isContactReviewAvailable } from "@/lib/contact/availability";
import styles from "@/components/contact/contact.module.css";

const title = "Contacto";
const description = "Conversemos sobre las necesidades tecnológicas de tu empresa. Contactá a Estrada Engineering por correo corporativo o LinkedIn.";
const url = siteUrl("/contact");
export const metadata: Metadata = {
  title, description, alternates: pageAlternates("/contact"),
  openGraph: { title: "Contacto | Estrada Engineering", description, url, siteName: "Estrada Engineering", locale: "es_CR", type: "website", images: openGraphImages },
  twitter: { card: "summary_large_image", title: "Contacto | Estrada Engineering", description, images: twitterImages },
};

export default async function ContactPage() {
  const localReview = isContactReviewAvailable();
  let formReview = null;
  if (localReview) {
    const { ContactFormEntry } = await import("@/components/contact/ContactFormEntry");
    formReview = <Suspense fallback={<p className={styles.reviewNotice}>Preparando el formulario de revisión. Usá exclusivamente datos ficticios.</p>}><ContactFormEntry /></Suspense>;
  }
  return <div className={styles.page}>
    <ContactHero />
    {localReview ? <div className={styles.layout}>{formReview}<ContactChannels /></div> : <div className={styles.publicChannels}>
      <p className={styles.publicIntro}>Para iniciar una conversación, escribinos por los canales de contacto directo.</p><ContactChannels />
    </div>}
    <ContactNextSteps localReview={localReview} />
  </div>;
}
