import type { CommercialIconName } from "@/types/service-page";

const paths: Record<CommercialIconName, string> = {
  "ai-assistant": "M4 4h16v12H9l-5 4ZM8 8h8m-8 4h5M12 1v3",
  "ai-agent": "M8 3h8v8H8Zm4 8v4M3 19h5v4H3Zm13 0h5v4h-5ZM5.5 19v-4h13v4M11 7h2",
  "document-scan": "M8 3h7l4 4v14H8ZM15 3v5h4M11 12h5m-5 4h5M2 5V2h3M2 19v3h3",
  knowledge: "M2 4h7l3 3 3-3h7v15h-7l-3 3-3-3H2ZM12 7v15M5 8h3m-3 4h3m8-4h3m-3 4h3",
  "data-insight": "M3 3v18h18M7 17v-5m4 5V8m4 9v-7m4 7V5M17 3h5m-2.5-2.5v5",
  "ai-control": "m12 2 9 4v6c0 6-9 10-9 10S3 18 3 12V6ZM8 12l3 3 5-6",
  "cloud-architecture": "M6 12a4 4 0 0 1-1-7.8A7 7 0 0 1 18.6 4 4 4 0 0 1 18 12ZM12 12v4M4 19h4v4H4Zm12 0h4v4h-4ZM6 19v-3h12v3",
  "cloud-migration": "M6 14a4 4 0 0 1-1-7.8A7 7 0 0 1 18.6 6 4 4 0 0 1 18 14ZM12 22V10m-4 4 4-4 4 4",
  server: "M3 3h18v7H3ZM3 14h18v7H3ZM6 6.5h.01M6 17.5h.01M10 6.5h8m-8 11h8",
  containers: "m2 7 5-3 5 3v6l-5 3-5-3Zm0 0 5 3 5-3m-5 3v6m5-3 5-3 5 3v6l-5 3-5-3Zm0 0 5 3 5-3m-5 3v6",
  pipeline: "M2 10h5v5H2Zm15 0h5v5h-5ZM7 12.5h10M12 12V4m-3 0h6v5H9ZM12 15v6m-3 0h6",
  database: "M3 6c0-5 18-5 18 0s-18 5-18 0Zm0 0v12c0 5 18 5 18 0V6M3 12c0 5 18 5 18 0",
  "cost-performance": "M3 3v18h18M7 16l4-5 4 2 6-8m-5 0h5v5",
  recovery: "M4 9a8 8 0 1 1 0 6M4 3v6h6m2-2v6l4 2",
  custom: "m7 5-5 5 5 5m10-10 5 5-5 5M12 3l-3 14m6 3h7m-7-4h7m-5-2v4m3 0v4",
  browser: "M3 3h18v18H3ZM3 8h18M6 5.5h.01M9 5.5h.01M6 12h5v5H6m8-5h4m-4 4h4",
  cart: "M2 3h3l3 12h11l3-9H6M9 19a1 1 0 1 0 0 2 1 1 0 0 0 0-2m9 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2",
  mobile: "M7 2h10a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1ZM10 5h4m-3 14h2",
  enterprise: "M9 2h6v6H9ZM2 16h6v6H2Zm14 0h6v6h-6ZM12 8v4M5 16v-4h14v4",
  saas: "M6 14a4 4 0 0 1-1-7.87A7 7 0 0 1 18.6 5 4.5 4.5 0 0 1 18 14ZM5 18h4v4H5Zm10 0h4v4h-4ZM7 14v4m10-4v4",
  plug: "M7 3v5m5-5v5M5 8h9v3a4.5 4.5 0 0 1-9 0ZM9.5 16v3a2 2 0 0 0 2 2H17m0-3 3 3-3 3",
  refresh: "M3 10a9 9 0 0 1 16-5l2 3M21 2v6h-6m6 6A9 9 0 0 1 5 19l-2-3m0 6v-6h6",
  maintenance: "m14 6 4 4m-9 5-6 6-2-2 6-6m1-6a6 6 0 0 0 8 8l6-6-4 1-3-3 1-4Z",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 7 7",
  design: "m3 21 2-7L17 2l5 5L10 19ZM5 14l5 5M14 5l5 5M3 21l7-2",
  build: "m8 6-6 6 6 6m8-12 6 6-6 6M14 3l-4 18",
  delivery: "m3 7 9-5 9 5v10l-9 5-9-5ZM3 7l9 5 9-5m-9 5v10M8 5l9 5m-1 6 2 2 4-4",
};
export function CommercialIcon({ name }: { name: CommercialIconName }) {
  return <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={paths[name]} /></svg>;
}
