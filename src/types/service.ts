export type ServiceIcon = "code" | "cloud" | "automation" | "shield" | "flow" | "compass";
export type Service = {
    id: string;
    slug: string;
    name: string;
    summary: string;
    topics: readonly string[];
    icon: ServiceIcon;
    order: number;
    capabilityStatus: "pending-validation" | "validated";
    published: boolean;
    detailPageEnabled: boolean;
};
