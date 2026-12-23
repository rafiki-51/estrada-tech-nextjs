import { z } from "zod";
import { blogCategoryIds } from "./categories";
import { BlogContentError } from "./errors";

export const blogSlugPattern = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;

export function isValidIsoDate(value: string): boolean {
  if (!datePattern.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

const isoDate = z.string().refine(isValidIsoDate, "debe ser una fecha válida YYYY-MM-DD");

export const blogFrontmatterSchema = z.strictObject({
  title: z.string().trim().min(1, "no puede estar vacío"),
  // Optional shorter title for <title>, og:title and twitter:title.
  seoTitle: z.string().trim().min(1, "no puede estar vacío").max(60, "debe tener como máximo 60 caracteres").optional(),
  description: z.string().trim().min(50, "debe tener al menos 50 caracteres").max(200, "debe tener como máximo 200 caracteres"),
  abstractEn: z.string().trim().min(1, "no puede estar vacío"),
  category: z.enum(blogCategoryIds, { error: `debe ser una de: ${blogCategoryIds.join(", ")}` }),
  publishedAt: isoDate,
  updatedAt: isoDate.optional(),
  status: z.enum(["draft", "published"], { error: "debe ser draft o published" }),
}).superRefine((data, context) => {
  // ISO dates compare correctly as strings once validated.
  if (data.updatedAt && data.updatedAt < data.publishedAt) context.addIssue({ code: "custom", path: ["updatedAt"], message: "no puede ser anterior a publishedAt" });
});

export type BlogFrontmatter = z.infer<typeof blogFrontmatterSchema>;

const keyPattern = /^[A-Za-z][A-Za-z0-9]*$/;

// Restricted frontmatter: `key: value` lines between two `---` lines. No YAML.
export function splitFrontmatter(source: string, file: string): { fields: Record<string, string>; body: string; bodyLine: number } {
  const lines = source.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").split("\n");
  if (lines[0] !== "---") throw new BlogContentError(file, "falta el frontmatter (la primera línea debe ser ---)");
  const end = lines.indexOf("---", 1);
  if (end === -1) throw new BlogContentError(file, "el frontmatter no se cierra con ---");
  const fields: Record<string, string> = Object.create(null);
  for (let index = 1; index < end; index++) {
    const line = lines[index];
    if (line.trim() === "") continue;
    const separator = line.indexOf(":");
    const key = separator === -1 ? "" : line.slice(0, separator);
    if (!keyPattern.test(key)) throw new BlogContentError(file, `línea ${index + 1} del frontmatter no tiene la forma clave: valor`);
    if (key in fields) throw new BlogContentError(file, `campo "${key}" duplicado`);
    let value = line.slice(separator + 1).trim();
    if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
    fields[key] = value;
  }
  return { fields, body: lines.slice(end + 1).join("\n"), bodyLine: end + 2 };
}

export function parseFrontmatter(fields: Record<string, string>, file: string): BlogFrontmatter {
  const result = blogFrontmatterSchema.safeParse({ ...fields });
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  if (issue.code === "unrecognized_keys") throw new BlogContentError(file, `campo desconocido "${issue.keys.join('", "')}"`);
  const field = String(issue.path[0] ?? "frontmatter");
  const detail = fields[field] === undefined ? "es obligatorio" : issue.message;
  throw new BlogContentError(file, `campo "${field}" ${detail}`);
}
