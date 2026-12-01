import type { ServiceIcon } from "./service";
export type CompanyContent = {
  hero: { title: string; accent: string; description: string };
  about: { paragraphs: string[]; collaboration: string };
  mission: string;
  vision: string;
  values: { title: string; description: string; icon: ServiceIcon }[];
  philosophy: { title: string; accent: string; paragraphs: string[] };
  approach: string;
  founder: { name: string; role: string; paragraphs: string[] };
  contact: { title: string; label: string };
};
