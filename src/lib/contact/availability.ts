import "server-only";
import { appConfig } from "@/lib/app-config";

// Independent from portfolio visibility. No public or NEXT_PUBLIC switch.
export function isContactReviewAvailable(): boolean {
  return appConfig.profile === "review";
}
