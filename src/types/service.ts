export type ServiceIcon = "code" | "cloud" | "automation" | "shield" | "flow" | "compass";
export type Service = {
    id: string;
    slug: string;
    name: string;
    // Spanish label for Spanish prose and links (project pages); matches the service page <title>.
    spanishName: string;
    summary: string;
    topics: readonly string[];
    icon: ServiceIcon;
    order: number;
    capabilityStatus: "pending-validation" | "validated";
    published: boolean;
    detailPageEnabled: boolean;
};
