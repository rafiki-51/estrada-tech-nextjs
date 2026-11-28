import type { ServiceIcon as IconName } from "@/types/service";
const paths: Record<IconName, string> = {
    code: "m8 7-5 5 5 5m8-10 5 5-5 5M14 4l-4 16",
    cloud: "M6 18a4 4 0 0 1-1-7.87A7 7 0 0 1 18.6 9 4.5 4.5 0 0 1 18 18ZM9 14h6m-3-3v6",
    automation: "M7 7h10v10H7ZM9 2v5m6-5v5M9 17v5m6-5v5M2 9h5m-5 6h5m10-6h5m-5 6h5",
    shield: "m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6ZM8 12l3 3 5-6",
    flow: "M3 3h6v6H3ZM15 15h6v6h-6ZM9 6h6a3 3 0 0 1 3 3v6M6 9v6a3 3 0 0 0 3 3h6",
    compass: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM16 8l-2 6-6 2 2-6Z",
};
export function ServiceIcon({ name }: {
    name: IconName;
}) { return <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>; }
