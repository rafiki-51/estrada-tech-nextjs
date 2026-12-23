import type { NextConfig } from "next";
import { readFileSync } from "node:fs";
import { resolveConfig, assertCoherent } from "./scripts/app-config.mjs";
import { legacyRedirects } from "./src/lib/legacy-redirects.mjs";

const manifest = JSON.parse(readFileSync(new URL("./.app-build/manifest.json", import.meta.url), "utf8"));
assertCoherent(manifest, resolveConfig(process.env));
if (process.env.APP_CONTAINER_BUILD !== undefined && process.env.APP_CONTAINER_BUILD !== "1") throw new Error("APP_CONTAINER_BUILD inválido");

const nextConfig: NextConfig = {
  distDir: ".app-next",
  output: process.env.APP_CONTAINER_BUILD === "1" ? "standalone" : undefined,
  async headers() {
    return manifest.indexable ? [] : [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }, { key: "Cache-Control", value: "private, no-store" }] }];
  },
  async redirects() {
    return [{ source: "/projects/event-management-platform", destination: "/projects/invitaciones-digitales", permanent: true }, { source: "/projects/amipet", destination: "/projects/rafapet", permanent: true }, ...legacyRedirects.map(redirect => ({ ...redirect }))];
  },
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
