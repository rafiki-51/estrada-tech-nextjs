import type { BlogCategoryId } from "@/lib/blog/categories";

// Line icons in the ServiceIcon style: inline SVG, stroke currentColor, decorative.
const paths: Record<BlogCategoryId, string> = {
  "identidad-accesos": "M15 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM5 21v-2a5 5 0 0 1 5-5h4M17 14v7m0-7 3 1.5M17 17.5h3M14 21h6",
  "seguridad-nube": "M6 18a4 4 0 0 1-1-7.87A7 7 0 0 1 18.6 9 4.5 4.5 0 0 1 18 18ZM12 10.5l2.5 1v1.8c0 1.6-2.5 2.7-2.5 2.7s-2.5-1.1-2.5-2.7v-1.8Z",
  "ia-automatizacion": "M7 7h10v10H7ZM9 2v5m6-5v5M9 17v5m6-5v5M2 9h5m-5 6h5m10-6h5m-5 6h5M10 12h4",
  "ingenieria-software": "m8 7-5 5 5 5m8-10 5 5-5 5M14 4l-4 16",
};

export function BlogCategoryIcon({ category, size = 26 }: { category: BlogCategoryId; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={paths[category]} /></svg>;
}
