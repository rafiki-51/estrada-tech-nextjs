import "server-only";
// Named imports, like the other server modules: no default-export interop needed.
import { readdirSync, readFileSync, type Dirent } from "node:fs";
import { join } from "node:path";
import { cwd, env } from "node:process";
import { appConfig } from "@/lib/app-config";
import { BlogContentError } from "./errors";
import { assertInternalBlogLinks, buildPosts, toSummary, visiblePosts, type BlogPost, type BlogPostSummary } from "./posts";

const contentDirectory = "src/content/blog";

// Read once per server process: routes are statically generated at build time
// (dynamicParams = false), so this never runs on a request in production.
let cache: readonly BlogPost[] | undefined;

function loadAllPosts(): readonly BlogPost[] {
  if (cache) return cache;
  const directory = join(cwd(), "src", "content", "blog");
  let entries: Dirent[];
  try { entries = readdirSync(directory, { withFileTypes: true }); }
  catch { throw new BlogContentError(contentDirectory, "no se puede leer el directorio de contenido"); }
  const files = entries.sort((a, b) => a.name.localeCompare(b.name)).map(entry => {
    const file = `${contentDirectory}/${entry.name}`;
    if (!entry.isFile()) throw new BlogContentError(file, "solo se admiten archivos regulares .md");
    try { return { name: entry.name, source: readFileSync(join(directory, entry.name), "utf8") }; }
    catch { throw new BlogContentError(file, "archivo ilegible"); }
  });
  const built = buildPosts(files, contentDirectory);
  assertInternalBlogLinks(built, appConfig.profile);
  const posts = Object.freeze(built);
  // In development, re-read so Markdown edits show up without a restart.
  if (env.NODE_ENV === "production") cache = posts;
  return posts;
}

export function getVisibleBlogPosts(): BlogPost[] {
  return visiblePosts(loadAllPosts(), appConfig.profile);
}

export function getBlogPost(slug: string): BlogPost | undefined {
  return getVisibleBlogPosts().find(post => post.slug === slug);
}

// For the sitemap: status published only, independent of the profile.
export function getPublishedBlogPosts(): BlogPostSummary[] {
  return loadAllPosts().filter(post => post.status === "published").map(toSummary);
}
