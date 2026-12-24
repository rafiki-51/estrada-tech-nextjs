import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { sha256 } from "./artifact-validation.mjs";
import { resolveConfig, assertCoherent } from "./app-config.mjs";
import { candidatesFile, publishedContextFile } from "./project-content.mjs";

// Explicit audited snapshot: adding a source/resource requires review of this list.
export const commonFiles = Object.freeze([
  ".dockerignore",
  "Dockerfile",
  "eslint.config.mjs",
  "next.config.ts",
  "package-lock.json",
  "package.json",
  "postcss.config.mjs",
  "public/file.svg",
  "public/globe.svg",
  "public/logo-512.png",
  "public/next.svg",
  "public/vercel.svg",
  "public/window.svg",
  "scripts/app-config.mjs",
  "scripts/app.mjs",
  "scripts/artifact-validation.mjs",
  "scripts/container-build.mjs",
  "scripts/container-context.mjs",
  "scripts/container-entrypoint.mjs",
  "scripts/inspect-runtime-artifact.mjs",
  "scripts/project-content.mjs",
  "src/app/about/page.tsx",
  "src/app/api/contact/route.ts",
  "src/app/blog/[slug]/page.tsx",
  "src/app/blog/page.tsx",
  "src/app/contact/page.tsx",
  "src/app/en-profile/page.tsx",
  "src/app/favicon.ico",
  "src/app/globals.css",
  "src/app/layout.tsx",
  "src/app/opengraph-image.alt.txt",
  "src/app/opengraph-image.png",
  "src/app/page.tsx",
  "src/app/privacy/page.tsx",
  "src/app/professional-profile/page.tsx",
  "src/app/projects/[slug]/page.tsx",
  "src/app/projects/page.tsx",
  "src/app/robots.ts",
  "src/app/services/[slug]/page.tsx",
  "src/app/sitemap.ts",
  "src/components/JsonLd.tsx",
  "src/components/ServiceIcon.tsx",
  "src/components/about/CorporateAbout.tsx",
  "src/components/about/about.module.css",
  "src/components/blog/BlogArticle.tsx",
  "src/components/blog/BlogCard.tsx",
  "src/components/blog/BlogCatalog.tsx",
  "src/components/blog/BlogCategoryIcon.tsx",
  "src/components/blog/BlogIndex.tsx",
  "src/components/blog/MarkdownContent.tsx",
  "src/components/blog/blog.module.css",
  "src/components/contact/ContactChannels.tsx",
  "src/components/contact/ContactForm.tsx",
  "src/components/contact/ContactFormEntry.tsx",
  "src/components/contact/ContactHero.tsx",
  "src/components/contact/ContactNextSteps.tsx",
  "src/components/contact/contact.module.css",
  "src/components/home/ContactSection.tsx",
  "src/components/home/DifferentiatorsSection.tsx",
  "src/components/home/FeaturedProjectsSection.tsx",
  "src/components/home/HeroGraphic.tsx",
  "src/components/home/HeroSection.tsx",
  "src/components/home/ProcessSection.tsx",
  "src/components/home/ServiceCard.tsx",
  "src/components/home/ServicesSection.tsx",
  "src/components/layout/SiteFooter.tsx",
  "src/components/layout/SiteHeader.tsx",
  "src/components/layout/SiteNav.tsx",
  "src/components/privacy/PrivacyPolicy.tsx",
  "src/components/privacy/privacy.module.css",
  "src/components/profile/FounderProfile.tsx",
  "src/components/profile/profile.module.css",
  "src/components/projects/FeaturedProjects.tsx",
  "src/components/projects/PortfolioHero.tsx",
  "src/components/projects/PortfolioPage.tsx",
  "src/components/projects/ProjectArchitecture.tsx",
  "src/components/projects/ProjectCapabilities.tsx",
  "src/components/projects/ProjectCard.tsx",
  "src/components/projects/ProjectCatalog.tsx",
  "src/components/projects/ProjectContactSection.tsx",
  "src/components/projects/ProjectDetail.tsx",
  "src/components/projects/ProjectDiagram.tsx",
  "src/components/projects/ProjectGraphic.tsx",
  "src/components/projects/ProjectReviewNotice.tsx",
  "src/components/projects/ProjectScope.tsx",
  "src/components/projects/ProjectTechnologyGroups.tsx",
  "src/components/projects/ProjectVisual.tsx",
  "src/components/projects/projects.module.css",
  "src/components/services/BusinessNeedsSection.tsx",
  "src/components/services/CommercialIcon.tsx",
  "src/components/services/ServiceCatalogSection.tsx",
  "src/components/services/ServiceContactSection.tsx",
  "src/components/services/ServiceHero.tsx",
  "src/components/services/ServiceHeroGraphic.tsx",
  "src/components/services/ServicePage.tsx",
  "src/components/services/ServiceProcessSection.tsx",
  "src/components/services/SolutionExampleGraphic.tsx",
  "src/components/services/SolutionExamplesSection.tsx",
  "src/components/services/services.module.css",
  "src/content/blog/ia-en-las-empresas.md",
  "src/content/blog/iam-explicado-simple.md",
  "src/content/company.ts",
  "src/content/contact.ts",
  "src/content/founder-profile.ts",
  "src/content/privacy.ts",
  "src/content/project-categories.ts",
  "src/content/project-publication.mjs",
  "src/content/service-pages/ai-automation.ts",
  "src/content/service-pages/cloud-solutions.ts",
  "src/content/service-pages/cybersecurity.ts",
  "src/content/service-pages/digital-transformation.ts",
  "src/content/service-pages/index.ts",
  "src/content/service-pages/software-engineering.ts",
  "src/content/service-pages/technology-consulting.ts",
  "src/content/services.ts",
  "src/lib/app-config.ts",
  "src/lib/blog/categories.ts",
  "src/lib/blog/content.ts",
  "src/lib/blog/errors.ts",
  "src/lib/blog/format.ts",
  "src/lib/blog/frontmatter.ts",
  "src/lib/blog/markdown.ts",
  "src/lib/blog/posts.ts",
  "src/lib/blog/seo.ts",
  "src/lib/contact/availability.ts",
  "src/lib/contact/navigation.ts",
  "src/lib/contact/schema.ts",
  "src/lib/contact/server/handler.ts",
  "src/lib/contact/server/lifecycle-record.ts",
  "src/lib/contact/server/lifecycle.ts",
  "src/lib/contact/server/policy.ts",
  "src/lib/contact/server/store.ts",
  "src/lib/json-ld.ts",
  "src/lib/legacy-redirects.mjs",
  "src/lib/navigation.ts",
  "src/lib/organization-seo.ts",
  "src/lib/privacy/availability.ts",
  "src/lib/profile-metadata.ts",
  "src/lib/project-filter.ts",
  "src/lib/project-presentation.ts",
  "src/lib/projects.ts",
  "src/lib/site-metadata.ts",
  "src/lib/sitemap-entries.ts",
  "src/lib/social-image.ts",
  "src/types/company.ts",
  "src/types/contact.ts",
  "src/types/founder-profile.ts",
  "src/types/project.ts",
  "src/types/service-page.ts",
  "src/types/service.ts",
  "tests/container-runtime.test.mjs",
  "tsconfig.json"
]);
export const contextOwner = "estrada-engineering-container-context-v1";

// REVIEW carries the editorial inventory; PUBLIC carries only its derived published subset.
export function allowedFiles(profile) {
  if (!["public", "review"].includes(profile)) throw new Error("Perfil de contexto inválido");
  return [...commonFiles, profile === "review" ? candidatesFile : publishedContextFile].sort();
}

// Repository file a context entry comes from. The derived PUBLIC file has no copy in the
// repository: its freshness is tied to the inventory it is generated from.
export function sourcePath(relative) {
  return relative === publishedContextFile ? candidatesFile : relative;
}

export function safeFile(root, relative) {
  if (typeof relative !== "string" || relative.includes("\\") || relative.includes(":") || relative.split("/").some(part => !part || part === "." || part === "..") || path.isAbsolute(relative)) throw new Error("Ruta relativa no autorizada");
  const base = path.resolve(root);
  if (fs.lstatSync(base).isSymbolicLink()) throw new Error("Raíz enlazada no autorizada");
  let current = base;
  for (const part of relative.split("/")) {
    current = path.join(current, part);
    const stat = fs.lstatSync(current);
    if (stat.isSymbolicLink()) throw new Error("Enlace o junction no autorizado");
  }
  if (!fs.statSync(current).isFile()) throw new Error("La entrada no es un archivo");
  return current;
}

export function contextDigest(receipt) {
  return sha256(JSON.stringify({ owner: receipt.owner, schemaVersion: receipt.schemaVersion, config: receipt.config, provenance: receipt.provenance, files: receipt.files }));
}

// Inventory recorded by a snapshot's own receipt. Only for checking a snapshot that is
// about to be retired, never one that will be built: it must still be well formed.
function receiptInventory(paths) {
  assert.ok(paths.length > 0, "Inventario del recibo vacío");
  assert.ok(paths.every(file => typeof file === "string"), "Inventario del recibo inválido");
  assert.equal(new Set(paths).size, paths.length, "Inventario del recibo con duplicados");
  assert.ok(paths.every((file, index) => index === 0 || paths[index - 1] < file), "Inventario del recibo desordenado");
  assert.ok(!paths.includes("build-context.json"), "El recibo no puede inventariarse a sí mismo");
  return paths;
}

// inventory "current" (default): the receipt must list exactly HEAD's allowlist for the
// profile. inventory "receipt": the expected inventory comes from the receipt itself.
// Every other check is the same in both modes.
export function verifyContext(root, { dependencies = false, applicationLock = false, inventory = "current" } = {}) {
  if (inventory !== "current" && inventory !== "receipt") throw new Error("Modo de inventario no autorizado");
  const receipt = JSON.parse(fs.readFileSync(safeFile(root, "build-context.json"), "utf8"));
  assert.equal(receipt.owner, contextOwner);
  assert.equal(receipt.schemaVersion, 1);
  const config = resolveConfig({ APP_ENV: receipt.config?.appEnv, APP_BUILD_PROFILE: receipt.config?.profile, APP_ORIGIN: receipt.config?.origin });
  assertCoherent(receipt.config, config);
  assert.equal(receipt.contextDigest, contextDigest(receipt), "Digest del contexto incompatible");
  assert.match(receipt.provenance?.baseCommit ?? "", /^[a-f0-9]{40}$/);
  assert.equal(typeof receipt.provenance?.workingTreeDirty, "boolean");
  assert.ok(Array.isArray(receipt.files), "Inventario no autorizado");
  const listed = receipt.files.map(file => file.path);
  const expected = inventory === "receipt" ? receiptInventory(listed) : allowedFiles(config.profile);
  assert.deepEqual(listed, expected, "Inventario no autorizado");
  for (const file of receipt.files) {
    assert.match(file.sha256, /^[a-f0-9]{64}$/);
    assert.match(file.sourceHash, /^[a-f0-9]{64}$/);
    const bytes = fs.readFileSync(safeFile(root, file.path));
    assert.equal(bytes.length, file.bytes, "Tamaño de entrada incompatible");
    assert.equal(sha256(bytes), file.sha256, "Hash de entrada incompatible");
  }
  const actual = [];
  function visit(directory, prefix = "") {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const name = prefix + entry.name;
      if (entry.isSymbolicLink()) throw new Error("Enlace no autorizado en contexto");
      if (!prefix && ((dependencies && name === "node_modules") || (applicationLock && name === ".app-build.lock"))) continue;
      if (entry.isDirectory()) visit(path.join(directory, entry.name), name + "/");
      else actual.push(name);
    }
  }
  visit(root);
  assert.deepEqual(actual.sort(), [...expected, "build-context.json"].sort(), "Archivos extra o faltantes en contexto");
  return receipt;
}
