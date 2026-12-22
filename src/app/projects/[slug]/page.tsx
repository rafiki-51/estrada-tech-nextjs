import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { openGraphImages, pageAlternates, siteUrl, twitterImages } from "@/lib/site-metadata";
import { getProject, getVisibleProjects } from "@/lib/projects";
import { ProjectDetail } from "@/components/projects/ProjectDetail";
type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() { return getVisibleProjects().map(project => ({ slug: project.slug })); }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = getProject((await params).slug);
  if (!project) notFound();
  const title = project.seo?.title ?? project.name;
  const fullTitle = title.includes("Estrada Engineering") ? title : `${title} | Estrada Engineering`;
  const description = project.seo?.description ?? project.summary;
  const url = siteUrl(`/projects/${project.slug}`);
  return { title: { absolute: fullTitle }, description, alternates: pageAlternates(`/projects/${project.slug}`), openGraph: { title: fullTitle, description, url, siteName: "Estrada Engineering", locale: "es_CR", type: "website", images: openGraphImages }, twitter: { card: "summary_large_image", title: fullTitle, description, images: twitterImages } };
}
export default async function ProjectDetailPage({ params }: Props) {
  const project = getProject((await params).slug);
  if (!project) notFound();
  return <ProjectDetail project={project} />;
}
