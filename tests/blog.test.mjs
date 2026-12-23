import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { resolveConfig } from "../scripts/app-config.mjs";
import { allowedFiles } from "../scripts/container-context.mjs";
import { localReview, localPublic, production } from "./config-fixtures.mjs";

const nodeRequire = createRequire(import.meta.url);
const notFoundError = new Error("NEXT_HTTP_ERROR_FALLBACK;404");
const repoRoot = process.cwd();
const fixture = fs.readFileSync(path.join(repoRoot, "tests/fixtures/blog/subset-completo.md"), "utf8");

// Loads the real TypeScript sources in an isolated context, as privacy.test.mjs does.
function sourceLoader({ appConfig = resolveConfig(localReview), cwd = repoRoot, pathname = "/" } = {}) {
  const cache = new Map();
  function load(filename) {
    if (cache.has(filename)) return cache.get(filename).exports;
    const record = { exports: {} };
    cache.set(filename, record);
    const source = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX },
    }).outputText;
    function requireSource(name) {
      if (name === "server-only") return {};
      if (name === "@/lib/app-config") return { appConfig };
      if (name === "@build/content") return { projects: [] };
      if (name === "next/link") return { default: function LinkStub({ children, ...props }) { return React.createElement("a", props, children); } };
      if (name === "next/navigation") return { notFound() { throw notFoundError; }, usePathname: () => pathname };
      // The content loader resolves its directory from node:process; point it at the fixture root.
      if (name === "node:process") return { cwd: () => cwd, env: { NODE_ENV: "test" } };
      if (name.endsWith(".css")) { const styles = new Proxy({}, { get: (_, key) => key === "__esModule" ? false : key === "default" ? styles : String(key) }); return styles; }
      if (!name.startsWith("@/") && !name.startsWith(".")) return nodeRequire(name);
      const base = name.startsWith("@/") ? path.resolve(repoRoot, "src", name.slice(2)) : path.resolve(path.dirname(filename), name);
      const target = [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")].find(candidate => fs.existsSync(candidate) && fs.statSync(candidate).isFile());
      assert.ok(target, `Missing source module: ${name}`);
      return load(target);
    }
    vm.runInNewContext(source, { module: record, exports: record.exports, require: requireSource, URL, URLSearchParams });
    return record.exports;
  }
  return relative => load(path.resolve(repoRoot, relative));
}

const load = sourceLoader();
const { parseMarkdown, slugifyHeading } = load("src/lib/blog/markdown.ts");
const { splitFrontmatter, parseFrontmatter } = load("src/lib/blog/frontmatter.ts");
const { buildPosts, parsePost, readingMinutes, relatedPosts, visiblePosts, toSummary } = load("src/lib/blog/posts.ts");
const { formatLongDate, splitTitle } = load("src/lib/blog/format.ts");
const seo = load("src/lib/blog/seo.ts");
const { blogCategories, blogCategoryIds } = load("src/lib/blog/categories.ts");
const plain = value => JSON.parse(JSON.stringify(value));
// Values built inside the vm context have other-realm prototypes: compare their JSON form.
const same = (actual, expected, message) => assert.deepEqual(plain(actual), expected, message);
const md = body => parseMarkdown(body, "prueba.md");

function frontmatter(overrides = {}, extra = "") {
  const fields = {
    title: "Título de prueba", description: "Descripción de prueba con longitud suficiente para cumplir el mínimo.",
    abstractEn: "English abstract.", category: "identidad-accesos", publishedAt: "2026-05-01", status: "published", ...overrides,
  };
  return `---\n${Object.entries(fields).filter(([, value]) => value !== undefined).map(([key, value]) => `${key}: ${value}`).join("\n")}\n${extra}---\n\nCuerpo del artículo.\n`;
}

function withContent(files, run) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "estrada-blog-test-"));
  try {
    const directory = path.join(root, "src", "content", "blog");
    fs.mkdirSync(directory, { recursive: true });
    for (const [name, source] of Object.entries(files)) fs.writeFileSync(path.join(directory, name), source);
    run(root);
  } finally {
    if (path.dirname(root) !== path.resolve(os.tmpdir()) || !path.basename(root).startsWith("estrada-blog-test-")) throw new Error("Limpieza de prueba no autorizada");
    fs.rmSync(root, { recursive: true });
  }
}

// ---------- Renderer: admitted subset ----------

test("the fixture exercises every admitted construct", () => {
  const post = parsePost({ name: "subset-completo.md", source: fixture }, "tests/fixtures/blog");
  const types = post.document.blocks.map(block => block.type === "heading" ? `h${block.level}` : block.type === "list" ? (block.ordered ? "ol" : "ul") : block.type === "callout" ? `callout:${block.kind}` : block.type);
  for (const expected of ["paragraph", "h2", "h3", "ul", "ol", "code", "callout:practica", "callout:nota", "callout:atencion", "table", "conclusion"]) assert.ok(types.includes(expected), expected);
  const inline = post.document.blocks[0].content.map(node => node.type);
  same(inline.filter(type => type !== "text"), ["strong", "em", "code", "link", "link"]);
  const links = post.document.blocks[0].content.filter(node => node.type === "link");
  same(plain(links), [
    { type: "link", text: "enlace externo", href: "https://cloud.google.com/iam/docs", external: true },
    { type: "link", text: "ruta interna", href: "/services/cybersecurity", external: false },
  ]);
  // Paragraph lines are joined; code keeps its label and literal content.
  assert.match(post.document.blocks[0].content.at(-1).value, /Esta segunda línea continúa/);
  const codes = post.document.blocks.filter(block => block.type === "code");
  same(plain(codes), [
    { type: "code", label: "gcloud", value: "gcloud projects get-iam-policy mi-proyecto <sin-html>" },
    { type: "code", value: "texto sin etiqueta" },
  ]);
  const table = post.document.blocks.find(block => block.type === "table");
  assert.equal(table.header.length, 2);
  assert.equal(table.rows.length, 2);
  assert.equal(table.rows[0][1][0].type, "strong");
  const practice = post.document.blocks.find(block => block.type === "callout" && block.kind === "practica");
  assert.equal(practice.paragraphs.length, 2);
});

test("h2 ids are stable and unique, and the index ends with the conclusion", () => {
  const post = parsePost({ name: "subset-completo.md", source: fixture }, "tests/fixtures/blog");
  same(plain(post.document.toc), [
    { id: "primer-tema", text: "Primer tema" },
    { id: "primer-tema-2", text: "Primer tema" },
    { id: "conclusion-previa", text: "Conclusión previa" },
    { id: "conclusion", text: "Conclusión" },
  ]);
  assert.equal(slugifyHeading("¿Qué es IAM? Ámbito & Acción"), "que-es-iam-ambito-accion");
  // A literal "Conclusión" h2 never collides with the reserved conclusion id.
  const document = md("## Conclusión\n\nTexto.\n\n> [!CONCLUSION]\n> Fin.");
  same(plain(document.toc).map(entry => entry.id), ["conclusion-2", "conclusion"]);
  assert.equal(md("## Solo\n\nTexto.").toc.length, 1);
  assert.throws(() => md("## ¿?\n"), /identificador válido/);
});

test("rendered HTML uses React elements, escapes text and secures external links", () => {
  const { MarkdownContent } = load("src/components/blog/MarkdownContent.tsx");
  const post = parsePost({ name: "subset-completo.md", source: fixture }, "tests/fixtures/blog");
  const html = renderToStaticMarkup(React.createElement(MarkdownContent, { document: post.document }));
  for (const fragment of ["<h2 id=\"primer-tema\">", "<h2 id=\"primer-tema-2\">", "<h3>", "<ul>", "<ol>", "<strong>negrita</strong>", "<em>cursiva</em>", "<table>", "<th scope=\"col\">", "Buena práctica", "Nota", "Atención", "<figcaption>gcloud</figcaption>", "<figcaption>código</figcaption>", "id=\"conclusion\""]) assert.ok(html.includes(fragment), fragment);
  assert.ok(html.includes('href="https://cloud.google.com/iam/docs" rel="noopener noreferrer"'));
  assert.ok(html.includes('href="/services/cybersecurity"'));
  assert.ok(!/href="\/services\/cybersecurity" rel=/.test(html));
  assert.ok(html.includes("&lt;sin-html&gt;"), "code content is escaped text");
  assert.ok(!html.includes("<sin-html>"));
});

test("each table has its own accessible name and a column count for its minimum width", () => {
  const { MarkdownContent } = load("src/components/blog/MarkdownContent.tsx");
  const render = document => renderToStaticMarkup(React.createElement(MarkdownContent, { document }));
  const labels = html => [...html.matchAll(/aria-label="(Tabla[^"]*)"/g)].map(match => match[1]);
  const post = parsePost({ name: "subset-completo.md", source: fixture }, "tests/fixtures/blog");
  const fixtureHtml = render(post.document);
  same(labels(fixtureHtml), ["Tabla: Un subtítulo"]);
  assert.ok(fixtureHtml.includes("--table-columns:2"));
  assert.ok(fixtureHtml.includes("<table>"), "the table element itself stays plain");
  // Without a heading the name falls back to the table number.
  same(labels(render(md("| a | b |\n| --- | --- |\n| c | d |\n\n| e | f | g |\n| --- | --- | --- |\n| h | i | j |"))), ["Tabla 1", "Tabla 2"]);
  // Under a heading, h2 and h3 both name the table, and two tables never share a name.
  same(labels(render(md("## Tema\n\n| a | b |\n| --- | --- |\n| c | d |\n\n| e | f |\n| --- | --- |\n| g | h |\n\n### Detalle\n\n| i | j |\n| --- | --- |\n| k | l |"))),
    ["Tabla: Tema", "Tabla: Tema (2)", "Tabla: Detalle"]);
});

// ---------- Renderer: rejections ----------

test("every construct outside the subset fails with the file and line", () => {
  const rejected = {
    h1: "# Título",
    h4: "#### Demasiado profundo",
    "heading without space": "##Pegado",
    "raw HTML block": "<div>hola</div>",
    "raw HTML inline": "Texto con <span>html</span>.",
    "HTML comment": "Texto <!-- oculto -->",
    autolink: "Ver <https://example.com>",
    image: "![alt](https://example.com/a.png)",
    "javascript: link": "[x](javascript:alert)",
    "javascript: link with parens": "[x](javascript:alert(1))",
    "data: link": "[x](data:text/html;base64,AAAA)",
    "http: link": "[x](http://example.com)",
    "mailto: link": "[x](mailto:alguien@example.com)",
    "protocol-relative link": "[x](//evil.example.com)",
    "relative link": "[x](ruta/relativa)",
    "nested list": "- uno\n  - anidado",
    "indented line": "    código indentado",
    "unknown note": "> [!PELIGRO]\n> Texto",
    "plain blockquote": "> Una cita",
    "double conclusion": "> [!CONCLUSION]\n> Uno\n\n> [!CONCLUSION]\n> Dos",
    "empty note": "> [!NOTA]",
    "list inside note": "> [!NOTA]\n> - elemento",
    "star list": "* elemento",
    "plus list": "+ elemento",
    "paren list": "1) elemento",
    "horizontal rule": "---",
    "setext heading": "Título\n===",
    "link reference": "[ref]: https://example.com",
    "unclosed fence": "```json\n{}",
    "invalid fence label": "```<script>\nx\n```",
    "unclosed bold": "Texto **sin cierre",
    "unclosed italic": "Texto *sin cierre",
    "unclosed code": "Texto `sin cierre",
    "nested emphasis": "**negrita *con* cursiva**",
    "formatted link text": "[**x**](https://example.com)",
    strikethrough: "~~tachado~~",
    "bare bracket": "Texto [suelto] sin enlace",
    "table without separator": "| a | b |\n| c | d |",
    "table cell mismatch": "| a | b |\n| --- | --- |\n| c |",
    "list without blank line": "Párrafo\n- elemento",
    "list continuation": "- elemento\ncontinuación",
    "bold heading": "## Título **fuerte**",
  };
  for (const [name, body] of Object.entries(rejected)) {
    assert.throws(() => parseMarkdown(body, "src/content/blog/x.md", 10), error => error.name === "BlogContentError" && /src\/content\/blog\/x\.md: línea \d+/.test(error.message), name);
  }
});

// ---------- Frontmatter ----------

test("valid frontmatter parses, including quoted values and titles with colons", () => {
  const post = parsePost({ name: "valido.md", source: frontmatter({ title: "IAM: guía", updatedAt: "2026-05-02" }) });
  assert.equal(post.slug, "valido");
  assert.equal(post.title, "IAM: guía");
  assert.equal(post.updatedAt, "2026-05-02");
  assert.equal(post.file, "src/content/blog/valido.md");
  assert.equal(parsePost({ name: "comillas.md", source: frontmatter({ title: '"Con comillas: sí"' }) }).title, "Con comillas: sí");
  assert.equal(parsePost({ name: "crlf.md", source: frontmatter().replace(/\n/g, "\r\n") }).status, "published");
});

test("invalid frontmatter fails the build naming the file and the field", () => {
  const cases = [
    [{ title: "" }, /campo "title"/],
    [{ title: undefined }, /campo "title" es obligatorio/],
    [{ description: "Corta" }, /campo "description".*50/],
    [{ description: "x".repeat(201) }, /campo "description".*200/],
    [{ abstractEn: undefined }, /campo "abstractEn" es obligatorio/],
    [{ category: "otra" }, /campo "category"/],
    [{ status: "archived" }, /campo "status"/],
    [{ status: undefined }, /campo "status" es obligatorio/],
    [{ publishedAt: "2026-02-30" }, /campo "publishedAt" debe ser una fecha válida/],
    [{ publishedAt: "2026-5-1" }, /campo "publishedAt"/],
    [{ publishedAt: "01/05/2026" }, /campo "publishedAt"/],
    [{ updatedAt: "2026-04-30" }, /campo "updatedAt" no puede ser anterior a publishedAt/],
    [{ updatedAt: "" }, /campo "updatedAt"/],
    [{ author: "Otra persona" }, /campo desconocido "author"/],
  ];
  for (const [overrides, pattern] of cases) {
    assert.throws(() => parsePost({ name: "malo.md", source: frontmatter(overrides) }), error => error.name === "BlogContentError" && error.message.includes("src/content/blog/malo.md") && pattern.test(error.message), JSON.stringify(overrides));
  }
  assert.throws(() => parsePost({ name: "x.md", source: frontmatter({}, "title: Repetido\n") }), /campo "title" duplicado/);
  // seoTitle is optional, non-empty and at most 60 characters (fail-closed, naming file and field).
  assert.equal(parsePost({ name: "x.md", source: frontmatter() }).seoTitle, undefined);
  assert.equal(parsePost({ name: "x.md", source: frontmatter({ seoTitle: "A".repeat(60) }) }).seoTitle, "A".repeat(60));
  for (const seoTitle of ["A".repeat(61), ""]) {
    assert.throws(() => parsePost({ name: "seo.md", source: frontmatter({ seoTitle }) }), error => error.name === "BlogContentError" && error.message.includes("src/content/blog/seo.md") && error.message.includes('campo "seoTitle"'));
  }
  assert.throws(() => parsePost({ name: "x.md", source: frontmatter({}, "tags:\n  - nested\n") }), /clave: valor/);
  assert.throws(() => parsePost({ name: "x.md", source: "Sin frontmatter" }), /falta el frontmatter/);
  assert.throws(() => parsePost({ name: "x.md", source: "---\ntitle: x\n" }), /no se cierra/);
  assert.throws(() => parsePost({ name: "x.md", source: frontmatter().replace("Cuerpo del artículo.", "") }), /cuerpo del artículo está vacío/);
  // Direct schema use rejects unknown keys too.
  assert.throws(() => parseFrontmatter({ ...splitFrontmatter(frontmatter(), "x.md").fields, extra: "1" }, "x.md"), /campo desconocido "extra"/);
});

test("slugs come from the file name, must match the pattern and be unique", () => {
  for (const name of ["Mayusculas.md", "con_guion_bajo.md", "-inicio.md", "fin-.md", "doble--guion.md", "tilde-á.md", "sin-extension", "otro.markdown", "nota.MD"]) {
    assert.throws(() => parsePost({ name, source: frontmatter() }), /BlogContentError|inválido|\.md/, name);
  }
  assert.equal(parsePost({ name: "iam-2027-guia.md", source: frontmatter() }).slug, "iam-2027-guia");
  assert.throws(() => buildPosts([{ name: "a.md", source: frontmatter() }, { name: "a.md", source: frontmatter() }]), /slug "a" duplicado/);
});

test("reading time, ordering, related articles, dates and two-tone titles", () => {
  assert.equal(readingMinutes("palabra"), 1);
  assert.equal(readingMinutes(Array(200).fill("palabra").join(" ")), 1);
  assert.equal(readingMinutes(Array(201).fill("palabra").join(" ")), 2);
  assert.equal(readingMinutes("## ### - 1. **"), 1, "markup without words counts as minimum");
  const posts = buildPosts([
    { name: "b.md", source: frontmatter({ publishedAt: "2026-01-10" }) },
    { name: "a.md", source: frontmatter({ publishedAt: "2026-01-10", category: "seguridad-nube" }) },
    { name: "c.md", source: frontmatter({ publishedAt: "2026-03-01", category: "seguridad-nube" }) },
    { name: "d.md", source: frontmatter({ publishedAt: "2025-12-01" }) },
  ]);
  same(posts.map(post => post.slug), ["c", "a", "b", "d"]);
  same(relatedPosts(posts.find(post => post.slug === "d"), posts).map(post => post.slug), ["b", "c"]);
  same(relatedPosts(posts[0], posts.slice(0, 1)), []);
  assert.equal(formatLongDate("2027-01-15"), "15 de enero de 2027");
  assert.equal(formatLongDate("2026-12-31"), "31 de diciembre de 2026");
  same(plain(splitTitle("IAM explicado simple: identidad, accesos y privilegios")), { lead: "IAM explicado simple:", accent: "identidad, accesos y privilegios" });
  same(plain(splitTitle("Sin dos puntos")), { lead: "Sin dos puntos", accent: "" });
  assert.equal(toSummary(posts[0]).document, undefined, "summaries never carry the body");
});

test("category map covers every category with an existing service and a valid CTA", () => {
  const { services } = load("src/content/services.ts");
  same(Object.keys(blogCategories), [...blogCategoryIds]);
  same(blogCategoryIds.map(id => blogCategories[id].label), ["Identidad y accesos", "Seguridad en la nube", "IA y automatización", "Ingeniería de software"]);
  same(blogCategoryIds.map(id => blogCategories[id].serviceSlug), ["cybersecurity", "cybersecurity", "ai-automation", "software-engineering"]);
  for (const id of blogCategoryIds) {
    const category = blogCategories[id];
    const service = services.find(item => item.slug === category.serviceSlug);
    assert.ok(service?.published && service.detailPageEnabled, id);
    assert.equal(category.serviceName, undefined, "the service name comes from services.ts, never a copy");
    assert.ok(category.ctaTitle.endsWith(category.ctaAccent) && category.ctaAccent.length < category.ctaTitle.length, id);
    assert.ok(!/\b(podés|tenés|querés|necesitás|contanos)\b/i.test(category.ctaTitle + category.ctaText), "CTA uses tuteo");
  }
  assert.equal(blogCategories["identidad-accesos"].ctaTitle, "¿Necesitas ordenar los accesos de tu empresa?");
});

// ---------- Visibility by profile ----------

const draftSource = frontmatter({ status: "draft", title: "Borrador interno" });
const publishedSource = frontmatter({ title: "Publicado", publishedAt: "2026-02-01" });

test("drafts are visible only in REVIEW; PUBLIC, PRD and unknown profiles see published only", () => {
  const posts = buildPosts([{ name: "borrador.md", source: draftSource }, { name: "publicado.md", source: publishedSource }]);
  // borrador (2026-05-01) is newer than publicado (2026-02-01): publishedAt descending.
  same(visiblePosts(posts, "review").map(post => post.slug), ["borrador", "publicado"]);
  for (const profile of ["public", undefined, "unknown"]) same(visiblePosts(posts, profile).map(post => post.slug), ["publicado"]);
});

test("the real draft generates a route in REVIEW and is a 404 in PUBLIC and PRD", async () => {
  const review = sourceLoader({ appConfig: resolveConfig(localReview) });
  const reviewPage = review("src/app/blog/[slug]/page.tsx");
  assert.equal(reviewPage.dynamicParams, false);
  assert.ok(reviewPage.generateStaticParams().some(params => params.slug === "iam-explicado-simple"));
  const element = await reviewPage.default({ params: Promise.resolve({ slug: "iam-explicado-simple" }) });
  const html = renderToStaticMarkup(element);
  assert.ok(html.includes("Borrador"));
  assert.ok(html.includes('lang="en"') && html.includes("IN ENGLISH"));
  assert.ok(html.includes("EN ESTE ARTÍCULO"));
  assert.match(html, /<time datetime="2027-01-15">15 de enero de 2027<\/time>/i);
  assert.ok(html.includes('href="/services/cybersecurity"') && html.includes('href="/contact"'));
  for (const config of [resolveConfig(localPublic), resolveConfig(production)]) {
    const page = sourceLoader({ appConfig: config })("src/app/blog/[slug]/page.tsx");
    assert.equal(page.dynamicParams, false);
    assert.ok(!page.generateStaticParams().some(params => params.slug === "iam-explicado-simple"));
    await assert.rejects(page.default({ params: Promise.resolve({ slug: "iam-explicado-simple" }) }), error => error === notFoundError);
    await assert.rejects(page.generateMetadata({ params: Promise.resolve({ slug: "iam-explicado-simple" }) }), error => error === notFoundError);
    await assert.rejects(page.default({ params: Promise.resolve({ slug: "no-existe" }) }), error => error === notFoundError);
  }
});

test("listing shows the draft badge in REVIEW and the empty state when nothing is visible", () => {
  withContent({ "borrador.md": draftSource }, cwd => {
    const reviewHtml = renderToStaticMarkup(sourceLoader({ appConfig: resolveConfig(localReview), cwd })("src/app/blog/page.tsx").default());
    assert.ok(reviewHtml.includes("Borrador interno") && reviewHtml.includes("Borrador"));
    assert.ok(reviewHtml.includes('aria-pressed="true"'), "filter buttons render with aria-pressed");
    for (const label of ["Todos", "Identidad y accesos", "Seguridad en la nube", "IA y automatización", "Ingeniería de software"]) assert.ok(reviewHtml.includes(`>${label}</button>`), label);
    const publicHtml = renderToStaticMarkup(sourceLoader({ appConfig: resolveConfig(localPublic), cwd })("src/app/blog/page.tsx").default());
    assert.ok(publicHtml.includes("Muy pronto publicaremos nuestros primeros artículos."));
    assert.ok(!publicHtml.includes("Borrador interno"));
    assert.ok(publicHtml.includes("Ideas para decidir mejor.") && publicHtml.includes("corporate-blog"));
  });
  withContent({}, cwd => {
    const html = renderToStaticMarkup(sourceLoader({ appConfig: resolveConfig(localReview), cwd })("src/app/blog/page.tsx").default());
    assert.ok(html.includes("Muy pronto publicaremos nuestros primeros artículos."));
  });
});

test("unreadable or unexpected content fails closed", () => {
  withContent({ "bueno.md": publishedSource, "notas.txt": "x" }, cwd => {
    assert.throws(() => sourceLoader({ cwd })("src/lib/blog/content.ts").getVisibleBlogPosts(), /notas\.txt/);
  });
  withContent({ "malo.md": frontmatter({ category: "otra" }) }, cwd => {
    assert.throws(() => sourceLoader({ cwd })("src/lib/blog/content.ts").getVisibleBlogPosts(), /src\/content\/blog\/malo\.md: campo "category"/);
  });
  const missing = fs.mkdtempSync(path.join(os.tmpdir(), "estrada-blog-test-"));
  try { assert.throws(() => sourceLoader({ cwd: missing })("src/lib/blog/content.ts").getVisibleBlogPosts(), /no se puede leer/); }
  finally { fs.rmSync(missing, { recursive: true }); }
});

test("the real content directory parses and holds exactly the two approved drafts", () => {
  const content = sourceLoader({ appConfig: resolveConfig(localReview) })("src/lib/blog/content.ts");
  const posts = content.getVisibleBlogPosts();
  // Same publishedAt: the slug breaks the tie ("ia-" sorts before "iam").
  same(posts.map(post => [post.slug, post.status, post.category, post.publishedAt]), [
    ["ia-en-las-empresas", "draft", "ia-automatizacion", "2027-01-15"],
    ["iam-explicado-simple", "draft", "identidad-accesos", "2027-01-15"],
  ]);
  assert.ok(posts.every(post => post.document.hasConclusion));
  same(content.getPublishedBlogPosts(), []);
  // The approved IA article links to the IAM one; the recorded line points at that link.
  const ia = posts.find(post => post.slug === "ia-en-las-empresas");
  const link = ia.document.internalLinks.find(item => item.href === "/blog/iam-explicado-simple");
  assert.ok(link);
  assert.ok(fs.readFileSync(path.join(repoRoot, ia.file), "utf8").split(/\r?\n/)[link.line - 1].includes("](/blog/iam-explicado-simple)"));
  // PUBLIC and PRD: no draft is visible, so nothing is validated or served.
  for (const config of [resolveConfig(localPublic), resolveConfig(production)]) same(sourceLoader({ appConfig: config })("src/lib/blog/content.ts").getVisibleBlogPosts(), []);
});

test("with two articles, the listing shows two cards and each article offers the other", async () => {
  const review = sourceLoader({ appConfig: resolveConfig(localReview) });
  const listing = renderToStaticMarkup(review("src/app/blog/page.tsx").default());
  assert.equal((listing.match(/<article/g) ?? []).length, 2);
  assert.ok(listing.includes('href="/blog/ia-en-las-empresas"') && listing.includes('href="/blog/iam-explicado-simple"'));
  assert.ok(listing.indexOf("/blog/ia-en-las-empresas") < listing.indexOf("/blog/iam-explicado-simple"));
  const page = review("src/app/blog/[slug]/page.tsx");
  for (const [slug, other, otherTitle] of [["iam-explicado-simple", "ia-en-las-empresas", "Inteligencia artificial en las empresas"], ["ia-en-las-empresas", "iam-explicado-simple", "¿Qué es IAM?"]]) {
    const html = renderToStaticMarkup(await page.default({ params: Promise.resolve({ slug }) }));
    assert.ok(html.includes("SIGUE LEYENDO") && html.includes("Más del blog"), slug);
    const related = html.slice(html.indexOf("SIGUE LEYENDO"));
    assert.equal((related.match(/<article/g) ?? []).length, 1, slug);
    assert.ok(related.includes(`href="/blog/${other}"`) && related.includes(otherTitle), slug);
    assert.ok(!related.includes(`href="/blog/${slug}"`), "an article is never related to itself");
  }
  // A single visible article has nothing to recommend: the section is hidden.
  const lone = frontmatter({ title: "Publicado" });
  const single = fs.mkdtempSync(path.join(os.tmpdir(), "estrada-blog-test-"));
  try {
    fs.mkdirSync(path.join(single, "src", "content", "blog"), { recursive: true });
    fs.writeFileSync(path.join(single, "src", "content", "blog", "unico.md"), lone);
    const loneHtml = renderToStaticMarkup(await sourceLoader({ appConfig: resolveConfig(localPublic), cwd: single })("src/app/blog/[slug]/page.tsx").default({ params: Promise.resolve({ slug: "unico" }) }));
    assert.ok(loneHtml.includes("Publicado") && !loneHtml.includes("SIGUE LEYENDO"));
  } finally { fs.rmSync(single, { recursive: true }); }
});

// ---------- Internal blog links ----------

const withLink = (overrides, href) => frontmatter(overrides).replace("Cuerpo del artículo.", `Ver [otro artículo](${href}) y [contacto](/contact).`);
const loadVisible = (cwd, config) => sourceLoader({ appConfig: resolveConfig(config), cwd })("src/lib/blog/content.ts").getVisibleBlogPosts();

test("an internal /blog/<slug> link to another visible article is accepted", () => {
  withContent({ "origen.md": withLink({ title: "Origen" }, "/blog/destino"), "destino.md": publishedSource }, cwd => {
    for (const config of [localPublic, production, localReview]) assert.equal(loadVisible(cwd, config).length, 2, config.APP_ENV);
  });
  // Query, fragment and trailing slash still name the same article; other internal routes are untouched.
  for (const href of ["/blog/destino#seccion", "/blog/destino/", "/blog/destino?x=1"]) {
    withContent({ "origen.md": withLink({}, href), "destino.md": publishedSource }, cwd => assert.equal(loadVisible(cwd, localPublic).length, 2, href));
  }
  for (const href of ["/contact", "/services/cybersecurity", "/blog"]) {
    withContent({ "origen.md": withLink({}, href) }, cwd => assert.equal(loadVisible(cwd, localPublic).length, 1, href));
  }
});

test("a link to a slug that does not exist fails the build with file, line and slug", () => {
  withContent({ "origen.md": withLink({}, "/blog/fantasma"), "destino.md": publishedSource }, cwd => {
    for (const config of [localPublic, localReview]) {
      assert.throws(() => loadVisible(cwd, config), error => error.name === "BlogContentError" && /src\/content\/blog\/origen\.md: línea 10: .*"\/blog\/fantasma".*"fantasma", que no existe/.test(error.message), config.APP_BUILD_PROFILE);
    }
  });
});

test("a published article cannot link to a draft in PUBLIC, but can where the draft is visible", () => {
  withContent({ "ia.md": withLink({ title: "Publicado" }, "/blog/iam"), "iam.md": draftSource }, cwd => {
    for (const config of [localPublic, production]) {
      assert.throws(() => loadVisible(cwd, config), error => /src\/content\/blog\/ia\.md: línea 10: .*"iam", que no está visible en el perfil "public"/.test(error.message), config.APP_ENV);
    }
    // REVIEW shows both articles, so the link is valid there.
    assert.equal(loadVisible(cwd, localReview).length, 2);
  });
});

test("articles that are not visible are never validated", () => {
  // A draft with a broken link is ignored in PUBLIC (never served) but checked in REVIEW.
  withContent({ "borrador.md": withLink({ status: "draft" }, "/blog/fantasma"), "publicado.md": publishedSource }, cwd => {
    same(loadVisible(cwd, localPublic).map(post => post.slug), ["publicado"]);
    assert.throws(() => loadVisible(cwd, localReview), /borrador\.md: línea 10/);
  });
});

// ---------- SEO ----------

const siteUrl = pathname => new URL(pathname, "https://estradatechsolutions.com").toString();
const alternates = pathname => ({ canonical: siteUrl(pathname) });
const summary = { slug: "guia", title: "Guía: IAM", description: "Descripción", category: "identidad-accesos", publishedAt: "2026-05-01", status: "published", readingMinutes: 3 };

test("article and listing metadata include title, canonical, Open Graph article and Twitter", () => {
  const metadata = plain(seo.blogPostMetadata({ ...summary, updatedAt: "2026-06-01" }, { siteUrl, alternates }));
  same(metadata.title, { absolute: "Guía: IAM" });
  assert.equal(metadata.description, "Descripción");
  assert.equal(metadata.alternates.canonical, "https://estradatechsolutions.com/blog/guia");
  same(metadata.openGraph, {
    type: "article", title: "Guía: IAM", description: "Descripción", url: "https://estradatechsolutions.com/blog/guia",
    siteName: "Estrada Engineering", locale: "es_CR", publishedTime: "2026-05-01", modifiedTime: "2026-06-01", section: "Identidad y accesos", authors: ["Estrada Engineering"],
    images: [{ url: "https://estradatechsolutions.com/opengraph-image.png", width: 1200, height: 630, alt: "Estrada Engineering: ingeniería aplicada a los retos de tu negocio", type: "image/png" }],
  });
  assert.equal(metadata.twitter.card, "summary_large_image");
  same(metadata.twitter.images, [{ url: "https://estradatechsolutions.com/opengraph-image.png", width: 1200, height: 630, alt: "Estrada Engineering: ingeniería aplicada a los retos de tu negocio" }]);
  assert.equal(metadata.robots, undefined);
  // seoTitle replaces the title only in <title>, og:title and twitter:title.
  const seoMeta = plain(seo.blogPostMetadata({ ...summary, seoTitle: "Guía corta de IAM" }, { siteUrl, alternates }));
  same(seoMeta.title, { absolute: "Guía corta de IAM" });
  assert.equal(seoMeta.openGraph.title, "Guía corta de IAM");
  assert.equal(seoMeta.twitter.title, "Guía corta de IAM");
  assert.equal(plain(seo.blogPostingJsonLd({ ...summary, seoTitle: "Guía corta de IAM" }, siteUrl)).headline, "Guía: IAM");
  assert.equal(plain(seo.blogPostMetadata(summary, { siteUrl, alternates })).openGraph.modifiedTime, "2026-05-01");
  same(plain(seo.blogPostMetadata({ ...summary, status: "draft" }, { siteUrl, alternates })).robots, { index: false, follow: false });
  const index = plain(seo.blogIndexMetadata({ siteUrl, alternates }));
  same(index.title, { absolute: "Blog de tecnología para empresas | Estrada Engineering" });
  assert.equal(index.alternates.canonical, "https://estradatechsolutions.com/blog");
  assert.ok(index.description.length >= 50);
});

test("canonical follows the existing helpers: present only when indexable", () => {
  for (const [env, canonical] of [[production, true], [localPublic, false], [localReview, false]]) {
    const page = sourceLoader({ appConfig: resolveConfig(env) })("src/app/blog/page.tsx");
    assert.equal(Boolean(page.generateMetadata().alternates?.canonical), canonical, env.APP_ENV);
  }
});

test("JSON-LD BlogPosting and BreadcrumbList are complete and safely serialized", () => {
  const posting = seo.blogPostingJsonLd(summary, siteUrl);
  assert.equal(posting["@type"], "BlogPosting");
  assert.equal(posting.inLanguage, "es");
  assert.equal(posting.datePublished, "2026-05-01");
  assert.equal(posting.dateModified, "2026-05-01");
  same(plain(posting.author), { "@type": "Organization", name: "Estrada Engineering", url: "https://estradatechsolutions.com/" });
  // The publisher carries the approved 512x512 logo as an ImageObject; the author stays plain.
  same(plain(posting.publisher), { ...plain(posting.author), "@id": "https://estradatechsolutions.com/#organization", logo: { "@type": "ImageObject", url: "https://estradatechsolutions.com/logo-512.png", width: 512, height: 512 } });
  assert.equal(posting.author.logo, undefined);
  assert.equal(posting.mainEntityOfPage["@id"], "https://estradatechsolutions.com/blog/guia");
  const breadcrumb = seo.blogBreadcrumbJsonLd(summary, siteUrl);
  same(breadcrumb.itemListElement.map(item => item.name), ["Inicio", "Blog", "Guía: IAM"]);
  const hostile = { headline: "</script><script>alert(1)</script> & <!-- \u2028" };
  const serialized = seo.serializeJsonLd(hostile);
  assert.ok(!/[<>&\u2028]/.test(serialized), serialized);
  assert.ok(serialized.includes("\\u003c/script\\u003e") && serialized.includes("\\u0026"));
  same(JSON.parse(serialized), hostile, "escaping preserves the data");
  const { JsonLd } = load("src/components/JsonLd.tsx");
  const html = renderToStaticMarkup(React.createElement(JsonLd, { data: hostile }));
  assert.equal((html.match(/<\/script>/g) ?? []).length, 1, "the payload cannot close the script element");
});

test("dangerouslySetInnerHTML appears only in the JSON-LD component", () => {
  const files = [];
  (function walk(directory) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const name = path.join(directory, entry.name);
      if (entry.isDirectory()) walk(name); else if (/\.(tsx?|md)$/.test(entry.name)) files.push(name);
    }
  })(path.join(repoRoot, "src"));
  const users = files.filter(file => fs.readFileSync(file, "utf8").includes("dangerouslySetInnerHTML")).map(file => path.relative(repoRoot, file).replaceAll("\\", "/"));
  same(users, ["src/components/JsonLd.tsx"]);
});

test("sitemap lists /blog and published articles only, with lastModified, and nothing outside PRD", () => {
  const { buildSitemapEntries } = load("src/lib/sitemap-entries.ts");
  const blogPosts = [
    { slug: "publicado", status: "published", publishedAt: "2026-02-01" },
    { slug: "actualizado", status: "published", publishedAt: "2026-02-01", updatedAt: "2026-03-05" },
    { slug: "borrador", status: "draft", publishedAt: "2026-02-01" },
  ];
  const entries = plain(buildSitemapEntries({ indexable: true, servicePaths: ["/services/cybersecurity"], projectPaths: [], blogPosts, siteUrl }));
  assert.ok(entries.some(entry => entry.url === "https://estradatechsolutions.com/"));
  assert.ok(entries.some(entry => entry.url === "https://estradatechsolutions.com/services/cybersecurity"));
  same(entries.filter(entry => entry.url.includes("/blog")), [
    { url: "https://estradatechsolutions.com/blog" },
    { url: "https://estradatechsolutions.com/blog/publicado", lastModified: "2026-02-01" },
    { url: "https://estradatechsolutions.com/blog/actualizado", lastModified: "2026-03-05" },
  ]);
  same(buildSitemapEntries({ indexable: false, servicePaths: [], projectPaths: [], blogPosts, siteUrl }), []);
  const sitemapSource = fs.readFileSync(path.join(repoRoot, "src/app/sitemap.ts"), "utf8");
  assert.match(sitemapSource, /getPublishedBlogPosts\(\)/);
  assert.match(sitemapSource, /buildSitemapEntries/);
});

// ---------- Header and container ----------

test("header navigation adds Blog between Proyectos and Contacto with aria-current", () => {
  const { mainNavigation, isNavigationItemCurrent } = load("src/lib/navigation.ts");
  const labels = mainNavigation.map(item => item.label);
  same(labels, ["Soluciones", "Nosotros", "Cómo trabajamos", "Proyectos", "Blog", "Contacto"]);
  assert.equal(mainNavigation[4].href, "/blog");
  assert.equal(isNavigationItemCurrent("/blog", "/blog"), true);
  assert.equal(isNavigationItemCurrent("/blog", "/blog/iam-explicado-simple"), true);
  assert.equal(isNavigationItemCurrent("/blog", "/blogger"), false);
  assert.equal(isNavigationItemCurrent("/blog", "/"), false);
  assert.equal(isNavigationItemCurrent("/blog", null), false);
  assert.equal(isNavigationItemCurrent("/#soluciones", "/"), false);
  for (const [pathname, current] of [["/blog/iam-explicado-simple", 1], ["/", 0]]) {
    const { SiteHeader } = sourceLoader({ pathname })("src/components/layout/SiteHeader.tsx");
    const html = renderToStaticMarkup(React.createElement(SiteHeader));
    assert.equal((html.match(/aria-current="page"/g) ?? []).length, current, pathname);
    if (current) assert.match(html, /<a href="\/blog" aria-current="page">Blog<\/a>/);
    assert.ok(html.indexOf(">Proyectos<") < html.indexOf(">Blog<") && html.indexOf(">Blog<") < html.indexOf(">Contacto<"));
    // Server render: the six links are all there, and the menu button announces its state.
    const nav = html.slice(html.indexOf('<nav '), html.indexOf("</nav>"));
    assert.equal((nav.match(/<a /g) ?? []).length, 6, pathname);
    assert.ok(nav.includes('id="site-navigation"'));
    assert.ok(!nav.includes("data-hydrated") && !nav.includes("data-open"), "without JavaScript the links are never collapsed");
    const button = html.slice(html.indexOf("<button "), html.indexOf("</button>"));
    for (const fragment of ['type="button"', 'aria-expanded="false"', 'aria-controls="site-navigation"', 'aria-label="Abrir menú"']) assert.ok(button.includes(fragment), fragment);
    assert.ok(!button.includes("data-hydrated"));
  }
});

test("container inventory includes the blog sources and Markdown for PUBLIC and REVIEW", () => {
  const markdown = fs.readdirSync(path.join(repoRoot, "src/content/blog")).filter(name => name.endsWith(".md")).map(name => `src/content/blog/${name}`);
  assert.ok(markdown.length > 0);
  const blogSources = [];
  for (const directory of ["src/lib/blog", "src/components/blog"]) {
    for (const name of fs.readdirSync(path.join(repoRoot, directory))) blogSources.push(`${directory}/${name}`);
  }
  for (const profile of ["public", "review"]) {
    const files = allowedFiles(profile);
    for (const file of [...markdown, ...blogSources, "src/lib/navigation.ts", "src/lib/sitemap-entries.ts", "src/components/layout/SiteNav.tsx"]) assert.ok(files.includes(file), `${profile}: ${file}`);
    // Closed list: every inventoried blog file exists; test fixtures never enter the image.
    for (const file of files.filter(item => item.startsWith("src/content/blog/"))) assert.ok(markdown.includes(file), file);
    assert.ok(!files.some(file => file.startsWith("tests/fixtures/")));
  }
});
