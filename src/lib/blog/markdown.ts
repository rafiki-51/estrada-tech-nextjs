import { BlogContentError } from "./errors";

// Restricted Markdown -> typed AST. Anything outside the admitted subset is a
// build error: nothing is ignored silently and no raw HTML ever reaches React.
export type Inline =
  | { type: "text"; value: string }
  | { type: "strong"; value: string }
  | { type: "em"; value: string }
  | { type: "code"; value: string }
  | { type: "link"; text: string; href: string; external: boolean };

export type CalloutKind = "practica" | "nota" | "atencion";

export type Block =
  | { type: "heading"; level: 2; id: string; text: string; content: Inline[] }
  | { type: "heading"; level: 3; content: Inline[] }
  | { type: "paragraph"; content: Inline[] }
  | { type: "list"; ordered: boolean; items: Inline[][] }
  | { type: "code"; label?: string; value: string }
  | { type: "callout"; kind: CalloutKind; paragraphs: Inline[][] }
  | { type: "conclusion"; paragraphs: Inline[][] }
  | { type: "table"; header: Inline[][]; rows: Inline[][][] };

export type TocEntry = { id: string; text: string };
// Internal links with the source line of the Markdown file, for cross-article validation.
export type InternalLink = { href: string; line: number };
export type MarkdownDocument = { blocks: Block[]; toc: TocEntry[]; hasConclusion: boolean; internalLinks: InternalLink[] };

export const calloutLabels: Readonly<Record<CalloutKind, string>> = { practica: "Buena práctica", nota: "Nota", atencion: "Atención" };
export const conclusionId = "conclusion";
export const conclusionLabel = "Conclusión";

const calloutMarkers: Readonly<Record<string, CalloutKind | "conclusion">> = { PRACTICA: "practica", NOTA: "nota", ATENCION: "atencion", CONCLUSION: "conclusion" };
const codeLabelPattern = /^[a-z0-9][a-z0-9+#._-]*$/i;
const unorderedItem = /^- (.*)$/;
const orderedItem = /^\d+\. (.*)$/;
const tableSeparator = /^\|(?:\s*:?-{3,}:?\s*\|)+$/;

export function slugifyHeading(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

type Fail = (detail: string) => never;

function validateHref(href: string, fail: Fail): { href: string; external: boolean } {
  if (/^https:\/\//.test(href)) {
    let url: URL;
    try { url = new URL(href); } catch { return fail(`enlace inválido "${href}"`); }
    if (url.protocol !== "https:" || !url.hostname || url.username || url.password || /[\s<>"'`\\]/.test(href)) fail(`enlace inválido "${href}"`);
    return { href, external: true };
  }
  // Internal routes only: a single leading slash, never protocol-relative.
  if (/^\/(?!\/)[^\s<>"'`\\]*$/.test(href)) return { href, external: false };
  return fail(`enlace con esquema no permitido "${href}" (solo https:// o rutas que empiezan por /)`);
}

function assertPlain(value: string, construct: string, fail: Fail) {
  if (!value.trim()) fail(`${construct} vacío`);
  if (/[*`[\]]/.test(value)) fail(`formato anidado no admitido en ${construct}`);
  if (/<[A-Za-z/!?]/.test(value)) fail("HTML crudo no admitido");
}

export function parseInline(source: string, fail: Fail, onLink?: (href: string, external: boolean) => void): Inline[] {
  const nodes: Inline[] = [];
  let text = "";
  const flush = () => { if (text) { nodes.push({ type: "text", value: text }); text = ""; } };
  let index = 0;
  while (index < source.length) {
    const char = source[index];
    const rest = source.slice(index);
    if (char === "`") {
      const end = source.indexOf("`", index + 1);
      if (end === -1) fail("código en línea sin cerrar");
      const value = source.slice(index + 1, end);
      if (!value) fail("código en línea vacío");
      flush(); nodes.push({ type: "code", value }); index = end + 1; continue;
    }
    if (rest.startsWith("**")) {
      const end = source.indexOf("**", index + 2);
      if (end === -1) fail("negrita sin cerrar");
      const value = source.slice(index + 2, end);
      assertPlain(value, "negrita", fail);
      flush(); nodes.push({ type: "strong", value }); index = end + 2; continue;
    }
    if (char === "*") {
      const end = source.indexOf("*", index + 1);
      if (end === -1) fail("cursiva sin cerrar");
      const value = source.slice(index + 1, end);
      assertPlain(value, "cursiva", fail);
      flush(); nodes.push({ type: "em", value }); index = end + 1; continue;
    }
    if (rest.startsWith("![")) fail("imágenes no admitidas");
    if (char === "[") {
      const match = /^\[([^\]\n]*)\]\(([^()\s]*)\)/.exec(rest);
      if (!match) fail("sintaxis de enlace no reconocida");
      assertPlain(match[1], "texto de enlace", fail);
      const target = validateHref(match[2], fail);
      onLink?.(target.href, target.external);
      flush(); nodes.push({ type: "link", text: match[1], ...target });
      index += match[0].length; continue;
    }
    if (char === "<" && /^<[A-Za-z/!?]/.test(rest)) fail("HTML crudo no admitido");
    if (rest.startsWith("~~")) fail("tachado no admitido");
    text += char; index++;
  }
  flush();
  return nodes;
}

function headingContent(source: string, fail: Fail, parse: (source: string) => Inline[]): Inline[] {
  const content = parse(source);
  if (content.some(node => node.type !== "text" && node.type !== "code")) fail("los títulos solo admiten texto y código en línea");
  return content;
}

const plainText = (content: Inline[]) => content.map(node => node.type === "link" ? node.text : node.value).join("");

function splitRow(line: string, fail: Fail): string[] {
  if (!line.startsWith("|") || !line.endsWith("|") || line.length < 2) fail("fila de tabla mal formada");
  return line.slice(1, -1).split("|").map(cell => cell.trim());
}

// A line that would start any block construct outside the admitted subset.
function assertParagraphLine(line: string, fail: Fail) {
  if (/^\s/.test(line)) fail("indentación no admitida (listas anidadas o código indentado)");
  if (/^#/.test(line)) fail("encabezado no admitido (solo ## y ###)");
  if (/^[*+] /.test(line)) fail("marcador de lista no admitido (usa - o 1.)");
  if (/^\d+\)\s/.test(line)) fail("marcador de lista no admitido (usa 1.)");
  if (/^([-*_=])\1{2,}\s*$/.test(line) || /^=+\s*$/.test(line)) fail("separador o encabezado subrayado no admitido");
  if (/^\[[^\]]*\]:/.test(line)) fail("definición de enlace no admitida");
  if (/^<[A-Za-z/!?]/.test(line)) fail("HTML crudo no admitido");
  if (/^-\S/.test(line) || line === "-") fail("sintaxis no reconocida");
}

export function parseMarkdown(body: string, file: string, firstLine = 1): MarkdownDocument {
  const lines = body.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let lineIndex = 0;
  const fail: Fail = detail => { throw new BlogContentError(file, `línea ${firstLine + lineIndex}: ${detail}`); };
  let conclusions = 0;
  const internalLinks: InternalLink[] = [];
  let searchFrom = 0;
  // Resolve the line of an internal link inside the block being parsed.
  const onLink = (href: string, external: boolean) => {
    if (external) return;
    const needle = `](${href})`;
    let found = Math.min(lineIndex, lines.length - 1);
    for (let index = searchFrom; index <= Math.min(lineIndex, lines.length - 1); index++) if (lines[index].includes(needle)) { found = index; break; }
    searchFrom = found;
    internalLinks.push({ href, line: firstLine + found });
  };
  const inline = (source: string) => parseInline(source, fail, onLink);

  while (lineIndex < lines.length) {
    const line = lines[lineIndex];
    if (line.trim() === "") { lineIndex++; continue; }
    searchFrom = lineIndex;

    if (line.startsWith("```")) {
      const label = line.slice(3).trim();
      if (label && !codeLabelPattern.test(label)) fail(`etiqueta de bloque de código inválida "${label}"`);
      const start = lineIndex;
      const content: string[] = [];
      lineIndex++;
      while (lineIndex < lines.length && lines[lineIndex].trimEnd() !== "```") content.push(lines[lineIndex++]);
      if (lineIndex >= lines.length) { lineIndex = start; fail("bloque de código sin cerrar"); }
      lineIndex++;
      blocks.push({ type: "code", ...(label ? { label } : {}), value: content.join("\n") });
      continue;
    }

    if (line.startsWith("#")) {
      if (/^# /.test(line)) fail("el h1 está reservado para el título (usa ##)");
      const match = /^(#{2,3}) (.+)$/.exec(line);
      if (!match) fail("encabezado no admitido (solo ## y ###)");
      const content = headingContent(match[2].trim(), fail, inline);
      if (match[1].length === 2) blocks.push({ type: "heading", level: 2, id: "", text: plainText(content), content });
      else blocks.push({ type: "heading", level: 3, content });
      lineIndex++; continue;
    }

    if (line.startsWith(">")) {
      const marker = /^> \[!([A-Z]+)\]\s*$/.exec(line);
      if (!marker) fail("cita no admitida: usa > [!PRACTICA], > [!NOTA], > [!ATENCION] o > [!CONCLUSION]");
      const kind = calloutMarkers[marker[1]];
      if (!kind) fail(`nota de tipo desconocido "${marker[1]}"`);
      lineIndex++;
      const paragraphs: Inline[][] = [];
      let current: string[] = [];
      const close = () => { if (current.length) { paragraphs.push(inline(current.join(" "))); current = []; } };
      while (lineIndex < lines.length && lines[lineIndex].startsWith(">")) {
        const inner = lines[lineIndex].replace(/^> ?/, "");
        if (inner.trim() === "") close();
        else { assertParagraphLine(inner, fail); if (/^(- |\d+\. |```|\||>)/.test(inner)) fail("las notas solo admiten párrafos"); current.push(inner.trim()); }
        lineIndex++;
      }
      close();
      if (!paragraphs.length) { lineIndex--; fail("nota o conclusión vacía"); }
      if (kind === "conclusion") {
        if (++conclusions > 1) fail("solo se admite una conclusión por artículo");
        blocks.push({ type: "conclusion", paragraphs });
      } else blocks.push({ type: "callout", kind, paragraphs });
      continue;
    }

    if (line.startsWith("|")) {
      const header = splitRow(line.trimEnd(), fail);
      lineIndex++;
      if (lineIndex >= lines.length || !tableSeparator.test(lines[lineIndex].trimEnd())) fail("tabla sin fila separadora");
      if (splitRow(lines[lineIndex].trimEnd(), fail).length !== header.length) fail("el separador de la tabla no coincide con el encabezado");
      lineIndex++;
      const rows: Inline[][][] = [];
      while (lineIndex < lines.length && lines[lineIndex].startsWith("|")) {
        const cells = splitRow(lines[lineIndex].trimEnd(), fail);
        if (cells.length !== header.length) fail("la fila no tiene el mismo número de celdas que el encabezado");
        rows.push(cells.map(cell => inline(cell)));
        lineIndex++;
      }
      if (header.some(cell => !cell)) { lineIndex--; fail("encabezado de tabla con celdas vacías"); }
      blocks.push({ type: "table", header: header.map(cell => inline(cell)), rows });
      continue;
    }

    const listMatch = unorderedItem.exec(line) ?? orderedItem.exec(line);
    if (listMatch) {
      const ordered = !unorderedItem.test(line);
      const pattern = ordered ? orderedItem : unorderedItem;
      const items: Inline[][] = [];
      while (lineIndex < lines.length && lines[lineIndex].trim() !== "") {
        const item = pattern.exec(lines[lineIndex]);
        if (!item) {
          if (/^\s+(- |\d+\. |[*+] )/.test(lines[lineIndex])) fail("listas anidadas no admitidas");
          fail("la lista debe separarse con una línea en blanco y cada elemento ocupar una línea");
        }
        if (!item[1].trim()) fail("elemento de lista vacío");
        items.push(inline(item[1].trim()));
        lineIndex++;
      }
      blocks.push({ type: "list", ordered, items });
      continue;
    }

    const paragraph: string[] = [];
    while (lineIndex < lines.length && lines[lineIndex].trim() !== "") {
      const current = lines[lineIndex];
      // Block starts are handled above, so here they always follow paragraph text.
      if (/^(```|#|>|\|)/.test(current) || unorderedItem.test(current) || orderedItem.test(current)) fail("separa los bloques con una línea en blanco");
      assertParagraphLine(current, fail);
      paragraph.push(current.trim());
      lineIndex++;
    }
    blocks.push({ type: "paragraph", content: inline(paragraph.join(" ")) });
  }

  // Stable, unique h2 ids; the conclusion id is reserved when present.
  const used = new Set<string>(conclusions ? [conclusionId] : []);
  const toc: TocEntry[] = [];
  for (const block of blocks) {
    if (block.type !== "heading" || block.level !== 2) continue;
    const base = slugifyHeading(block.text);
    if (!base) throw new BlogContentError(file, `el título "${block.text}" no produce un identificador válido`);
    let id = base;
    for (let suffix = 2; used.has(id); suffix++) id = `${base}-${suffix}`;
    used.add(id);
    block.id = id;
    toc.push({ id, text: block.text });
  }
  if (conclusions) toc.push({ id: conclusionId, text: conclusionLabel });
  return { blocks, toc, hasConclusion: conclusions > 0, internalLinks };
}
