import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getEnabledServicePages, getServicePage } from "@/content/service-pages";
import { ServicePage } from "@/components/services/ServicePage";

type PageProps = { params: Promise<{ slug: string }> };
export const dynamicParams = false;

export function generateStaticParams() {
  return getEnabledServicePages().map(({ service }) => ({ slug: service.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const page = getServicePage((await params).slug);
  if (!page) notFound();
  const { service, content } = page;
  const title = `${content.seo.title} | Estrada Engineering`;
  const url = `https://estradatechsolutions.com/services/${service.slug}`;
  return {
    title: content.seo.title,
    description: content.seo.description,
    alternates: { canonical: url },
    openGraph: { title, description: content.seo.description, url, siteName: "Estrada Engineering", locale: "es_CR", type: "website" },
    twitter: { card: "summary", title, description: content.seo.description },
  };
}

export default async function ServiceDetailPage({ params }: PageProps) {
  const page = getServicePage((await params).slug);
  if (!page) notFound();
  return <ServicePage service={page.service} content={page.content} />;
}
