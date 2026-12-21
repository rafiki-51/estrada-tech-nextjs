// Client-safe presentation helpers (no parser, no Zod, no content).
export const blogAuthor = "Estrada Engineering";

const longDate = new Intl.DateTimeFormat("es-CR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
export function formatLongDate(isoDate: string): string {
  return longDate.format(new Date(`${isoDate}T00:00:00Z`));
}

// Two-tone title: split on the first colon; without one, the whole title is plain.
export function splitTitle(title: string): { lead: string; accent: string } {
  const index = title.indexOf(":");
  if (index === -1 || !title.slice(index + 1).trim()) return { lead: title, accent: "" };
  return { lead: title.slice(0, index + 1), accent: title.slice(index + 1).trim() };
}
