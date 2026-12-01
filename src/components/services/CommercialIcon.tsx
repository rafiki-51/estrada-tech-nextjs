import type { CommercialIconName } from "@/types/service-page";

const paths: Record<CommercialIconName, string> = {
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
