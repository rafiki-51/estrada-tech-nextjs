import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [{ source: "/projects/event-management-platform", destination: "/projects/invitaciones-digitales", permanent: true }, { source: "/projects/amipet", destination: "/projects/rafapet", permanent: true }];
  },
  images: {
    unoptimized: true,
  },
};

export default nextConfig;