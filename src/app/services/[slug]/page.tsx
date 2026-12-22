import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { openGraphImages, pageAlternates, siteUrl, twitterImages } from "@/lib/site-metadata";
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
  const url = siteUrl(`/services/${service.slug}`);
  return {
    title: content.seo.title,
    description: content.seo.description,
    alternates: pageAlternates(`/services/${service.slug}`),
    openGraph: { title, description: content.seo.description, url, siteName: "Estrada Engineering", locale: "es_CR", type: "website", images: openGraphImages },
    twitter: { card: "summary_large_image", title, description: content.seo.description, images: twitterImages },
  };
}

export default async function ServiceDetailPage({ params }: PageProps) {
  const page = getServicePage((await params).slug);
  if (!page) notFound();
  return <ServicePage service={page.service} content={page.content} />;
}
