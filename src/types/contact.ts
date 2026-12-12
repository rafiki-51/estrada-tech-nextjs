export type ContactSource = "home" | "service" | "portfolio";
export type ContactContext = { service?: string; source?: ContactSource };
export type ContactValues = {
  name: string;
  email: string;
  company: string;
  service: string;
  description: string;
  consent: boolean;
};
export type ContactField = keyof ContactValues;
export type ContactErrors = Partial<Record<ContactField, string>>;
export type ContactReviewState = "editing" | "invalid" | "validated-locally" | "sending" | "stored" | "failed";
