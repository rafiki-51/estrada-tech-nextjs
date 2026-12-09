import type { NextConfig } from "next";
import { readFileSync } from "node:fs";
import { resolveConfig, assertCoherent } from "./scripts/app-config.mjs";

const manifest = JSON.parse(readFileSync(new URL("./.app-build/manifest.json", import.meta.url), "utf8"));
assertCoherent(manifest, resolveConfig(process.env));

const nextConfig: NextConfig = {
  distDir: ".app-next",
  async headers() {
    return manifest.indexable ? [] : [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }, { key: "Cache-Control", value: "private, no-store" }] }];
  },
  async redirects() {
    return [{ source: "/projects/event-management-platform", destination: "/projects/invitaciones-digitales", permanent: true }, { source: "/projects/amipet", destination: "/projects/rafapet", permanent: true }];
  },
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
