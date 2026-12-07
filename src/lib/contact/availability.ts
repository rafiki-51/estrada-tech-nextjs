import "server-only";

// Independent from portfolio visibility. No public or NEXT_PUBLIC switch.
export function isContactReviewAvailable(): boolean {
  return process.env.NODE_ENV === "development" && process.env.VERCEL === undefined && process.env.VERCEL_ENV === undefined;
}
