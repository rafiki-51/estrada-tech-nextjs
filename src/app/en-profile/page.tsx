import { FounderProfile } from "@/components/profile/FounderProfile";
import { getProfileMetadata } from "@/lib/profile-metadata";

export const metadata = getProfileMetadata("en");
export default function EnglishProfilePage() { return <FounderProfile locale="en" />; }
