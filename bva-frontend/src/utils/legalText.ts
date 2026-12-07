/** Párrafos del texto plano publicado desde /admin: separados por una línea en blanco. */
export const legalParagraphs = (body: string): string[] =>
  body
    .replace(/\r\n/g, '\n')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
