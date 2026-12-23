// Permanent redirects for URLs of the previous site. Exact matches only: no
// wildcards, no path parameters. Plain .mjs so next.config.ts (which already
// imports scripts/app-config.mjs) and the tests can both load it.
export const legacyRedirects = Object.freeze([
  { source: "/blog/google-cloud-kms-conceptos-clave", destination: "/services/cybersecurity", permanent: true },
  { source: "/blog/automatizacion-script-a-producto", destination: "/services/ai-automation", permanent: true },
  { source: "/blog/marca-personal-ingeniero-cloud", destination: "/professional-profile", permanent: true },
  { source: "/projects/academic-system", destination: "/projects", permanent: true },
  { source: "/projects/gym-system", destination: "/projects", permanent: true },
  { source: "/projects/product-comparator", destination: "/projects", permanent: true },
].map(entry => Object.freeze(entry)));
