import { serializeJsonLd } from "@/lib/blog/seo";

// The only approved use of dangerouslySetInnerHTML in the blog: structured data
// serialized by serializeJsonLd, which escapes <, > and & (see tests/blog.test.mjs).
export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />;
}
