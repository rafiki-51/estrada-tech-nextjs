// Single source of the owner-approved PUBLIC portfolio. Plain .mjs so next.config.ts,
// the build launcher, the container staging and the tests read the same list.
// A slug here must also carry publication: "published" in project-candidates.ts,
// and vice versa: the build fails closed when both sets differ.
// The order of this list is the PUBLIC catalog order ("Todos"); REVIEW keeps the
// order of project-candidates.ts.
export const approvedPublishedSlugs = Object.freeze([
  "estrada-engineering",
  "containerized-applications-lab",
  "integracion-analisis-datos",
  "invitaciones-digitales",
]);

// Destination for legacy project URLs: the detail page when the project is approved
// for publication, the portfolio otherwise. Never points at a draft.
export function publishedProjectPath(slug) {
  return approvedPublishedSlugs.includes(slug) ? `/projects/${slug}` : "/projects";
}
