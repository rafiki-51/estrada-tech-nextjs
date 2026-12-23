import { services } from "@/content/services";
import type { ContactContext, ContactSource } from "@/types/contact";

export const ORIENTATION_SERVICE = "orientation";
export const contactServiceOptions = [
  ...services.filter(service => service.published).sort((a, b) => a.order - b.order)
    .map(service => ({ value: service.slug, label: service.spanishName })),
  { value: ORIENTATION_SERVICE, label: "Necesito orientación / No estoy seguro" },
] as const;

export function isContactService(value: string): boolean {
  return contactServiceOptions.some(option => option.value === value);
}

const sources: readonly ContactSource[] = ["home", "service", "portfolio"];
type Query = { getAll(name: string): string[] };

// Only allowlisted context is read. No URL, personal data or project id is retained.
export function parseContactContext(query: Query): ContactContext {
  const service = query.getAll("service");
  const source = query.getAll("source");
  return {
    ...(service.length === 1 && isContactService(service[0]) ? { service: service[0] } : {}),
    ...(source.length === 1 && sources.includes(source[0] as ContactSource) ? { source: source[0] as ContactSource } : {}),
  };
}

export function contactHref(context: ContactContext = {}): string {
  const query = new URLSearchParams();
  if (context.service && isContactService(context.service)) query.set("service", context.service);
  if (context.source && sources.includes(context.source)) query.set("source", context.source);
  return `/contact${query.size ? `?${query.toString()}` : ""}`;
}
