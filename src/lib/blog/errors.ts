// Every content defect fails the build with the file (and field or line) at fault.
export class BlogContentError extends Error {
  constructor(file: string, detail: string) {
    super(`Contenido del blog inválido en ${file}: ${detail}`);
    this.name = "BlogContentError";
  }
}
