import { FounderProfile } from "@/components/profile/FounderProfile";
import { getProfileMetadata } from "@/lib/profile-metadata";

export const metadata = getProfileMetadata("es");
export default function ProfessionalProfilePage() { return <FounderProfile locale="es" />; }
