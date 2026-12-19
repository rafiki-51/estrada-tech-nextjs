import "server-only";
import { appConfig } from "@/lib/app-config";

// The draft is visible only in REVIEW. Publishing it requires legal approval
// and an explicit change here; any other profile is denied.
export function isPrivacyDraftAvailable(): boolean {
  return appConfig.profile === "review";
}
