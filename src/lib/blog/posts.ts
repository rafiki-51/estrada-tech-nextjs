import type { BlogCategoryId } from "./categories";
import { BlogContentError } from "./errors";
import { blogSlugPattern, parseFrontmatter, splitFrontmatter, type BlogFrontmatter } from "./frontmatter";
import { parseMarkdown, type MarkdownDocument } from "./markdown";

const wordsPerMinute = 200;

export type BlogPost = BlogFrontmatter & {
  slug: string;
  file: string;
  readingMinutes: number;
  document: MarkdownDocument;
};

// Serializable summary for listings and client components: never the body.
export type BlogPostSummary = {
  slug: string;
  title: string;
  seoTitle?: string;
  description: string;
  category: BlogCategoryId;
  publishedAt: string;
  updatedAt?: string;
  status: BlogFrontmatter["status"];
  readingMinutes: number;
};

export type BlogSourceFile = { name: string; source: string };

export function countWords(body: string): number {
  return body.split(/\s+/).filter(token => /[\p{L}\p{N}]/u.test(token)).length;
}

export function readingMinutes(body: string): number {
  return Math.max(1, Math.ceil(countWords(body) / wordsPerMinute));
}

export function parsePost({ name, source }: BlogSourceFile, directory = "src/content/blog"): BlogPost {
  const file = `${directory}/${name}`;
  const match = /^(.+)\.md$/.exec(name);
  if (!match) throw new BlogContentError(file, "solo se admiten archivos .md");
  const slug = match[1];
  if (!blogSlugPattern.test(slug)) throw new BlogContentError(file, `slug "${slug}" inválido (debe cumplir ${blogSlugPattern})`);
  const { fields, body, bodyLine } = splitFrontmatter(source, file);
  const frontmatter = parseFrontmatter(fields, file);
  if (!body.trim()) throw new BlogContentError(file, "el cuerpo del artículo está vacío");
  return { ...frontmatter, slug, file, readingMinutes: readingMinutes(body), document: parseMarkdown(body, file, bodyLine) };
}

export function comparePosts(a: Pick<BlogPost, "publishedAt" | "slug">, b: Pick<BlogPost, "publishedAt" | "slug">): number {
  if (a.publishedAt !== b.publishedAt) return a.publishedAt < b.publishedAt ? 1 : -1;
  return a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0;
}

export function buildPosts(files: readonly BlogSourceFile[], directory?: string): BlogPost[] {
  const posts = files.map(file => parsePost(file, directory));
  const seen = new Map<string, string>();
  for (const post of posts) {
    const previous = seen.get(post.slug);
    if (previous) throw new BlogContentError(post.file, `slug "${post.slug}" duplicado (también en ${previous})`);
    seen.set(post.slug, post.file);
  }
  return posts.sort(comparePosts);
}

// Fail-closed: only REVIEW sees drafts; any other or unknown profile sees published only.
export function isPostVisible(post: Pick<BlogPost, "status">, profile: string | undefined): boolean {
  return post.status === "published" || profile === "review";
}

export function visiblePosts<T extends Pick<BlogPost, "status">>(posts: readonly T[], profile: string | undefined): T[] {
  return posts.filter(post => isPostVisible(post, profile));
}

const internalBlogLink = /^\/blog\/([^/?#]+)\/?(?:[?#].*)?$/;

// Fail-closed: a visible article may only link to other articles visible in the
// same profile. Invisible articles are not validated (they are never served).
export function assertInternalBlogLinks(posts: readonly BlogPost[], profile: string | undefined): void {
  const known = new Set(posts.map(post => post.slug));
  const visible = visiblePosts(posts, profile);
  const visibleSlugs = new Set(visible.map(post => post.slug));
  for (const post of visible) {
    for (const link of post.document.internalLinks) {
      const slug = internalBlogLink.exec(link.href)?.[1];
      if (slug === undefined || visibleSlugs.has(slug)) continue;
      const reason = known.has(slug) ? `no está visible en el perfil "${profile ?? "desconocido"}" (es un borrador)` : "no existe";
      throw new BlogContentError(post.file, `línea ${link.line}: el enlace "${link.href}" apunta al artículo "${slug}", que ${reason}`);
    }
  }
}

export function toSummary(post: BlogPost): BlogPostSummary {
  return {
    slug: post.slug, title: post.title, ...(post.seoTitle ? { seoTitle: post.seoTitle } : {}), description: post.description, category: post.category,
    publishedAt: post.publishedAt, ...(post.updatedAt ? { updatedAt: post.updatedAt } : {}),
    status: post.status, readingMinutes: post.readingMinutes,
  };
}

export function relatedPosts<T extends Pick<BlogPost, "slug" | "category" | "publishedAt">>(current: T, posts: readonly T[], limit = 2): T[] {
  const others = posts.filter(post => post.slug !== current.slug).sort(comparePosts);
  return [...others.filter(post => post.category === current.category), ...others.filter(post => post.category !== current.category)].slice(0, limit);
}

