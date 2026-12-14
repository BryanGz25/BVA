/**
 * PDF de texto sencillo (A4, Helvetica) sin dependencias: lo usan los agentes para guardar sus
 * reportes en Archivos, que solo acepta PDF, imágenes o XML. Admite tildes y eñes (WinAnsi);
 * lo que no cabe en esa codificación se reemplaza (₡ → «CRC», comillas tipográficas → rectas).
 */

export type PdfBlock = { kind: 'title' | 'heading' | 'text' | 'bullet' | 'small'; text: string }

const PAGE_W = 595
const PAGE_H = 842
const MARGIN = 56
const STYLE = {
  title: { font: 'F2', size: 16, gap: 10, width: 60 },
  heading: { font: 'F2', size: 12, gap: 8, width: 78 },
  text: { font: 'F1', size: 10, gap: 4, width: 96 },
  bullet: { font: 'F1', size: 10, gap: 3, width: 92 },
  small: { font: 'F1', size: 8, gap: 3, width: 120 },
} as const

/** Lleva el texto a lo que Helvetica con WinAnsi puede dibujar. */
export function toWinAnsi(text: string): string {
  return text
    .replace(/₡\s?/g, 'CRC ')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/…/g, '...')
    .replace(/[  ]/g, ' ')
    .replace(/[^\n -~¡-ÿ]/g, '')
}

const escape = (text: string) => text.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')

/** Parte un párrafo en líneas de como máximo `width` caracteres, sin cortar palabras si se puede. */
export function wrap(text: string, width: number): string[] {
  const lines: string[] = []
  for (const paragraph of text.split('\n')) {
    let line = ''
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      if (!line) line = word
      else if (line.length + 1 + word.length <= width) line += ` ${word}`
      else {
        lines.push(line)
        line = word
      }
      while (line.length > width) {
        lines.push(line.slice(0, width))
        line = line.slice(width)
      }
    }
    lines.push(line)
  }
  return lines
}

/** Arma el PDF: cada bloque con su estilo, y páginas nuevas cuando se llena una. */
export function buildPdf(blocks: readonly PdfBlock[]): Buffer {
  const pages: string[][] = [[]]
  let y = PAGE_H - MARGIN
  for (const block of blocks) {
    const style = STYLE[block.kind]
    const prefix = block.kind === 'bullet' ? '- ' : ''
    const lines = wrap(toWinAnsi(prefix + block.text), style.width)
    y -= style.gap
    for (const line of lines) {
      const lead = style.size * 1.35
      if (y - lead < MARGIN) {
        pages.push([])
        y = PAGE_H - MARGIN
      }
      y -= lead
      const x = block.kind === 'bullet' && !line.startsWith('- ') ? MARGIN + 10 : MARGIN
      pages.at(-1)!.push(`BT /${style.font} ${style.size} Tf ${x} ${y.toFixed(1)} Td (${escape(line)}) Tj ET`)
    }
  }

  const objects: string[] = []
  const add = (body: string) => objects.push(body) // número de objeto = índice + 1
  add('<< /Type /Catalog /Pages 2 0 R >>')
  add('') // páginas: se completa al final
  add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>')
  add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>')
  const kids: number[] = []
  for (const [index, content] of pages.entries()) {
    const footer = `BT /F1 8 Tf ${MARGIN} 30 Td (${escape(`Pagina ${index + 1} de ${pages.length}`)}) Tj ET`
    const stream = [...content, footer].join('\n')
    add(`<< /Length ${Buffer.byteLength(stream, 'latin1')} >>\nstream\n${stream}\nendstream`)
    const contentId = objects.length
    add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>`)
    kids.push(objects.length)
  }
  objects[1] = `<< /Type /Pages /Kids [${kids.map((id) => `${id} 0 R`).join(' ')}] /Count ${kids.length} >>`

  let out = '%PDF-1.4\n'
  const offsets: number[] = []
  for (const [index, body] of objects.entries()) {
    offsets.push(Buffer.byteLength(out, 'latin1'))
    out += `${index + 1} 0 obj\n${body}\nendobj\n`
  }
  const xref = Buffer.byteLength(out, 'latin1')
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  for (const offset of offsets) out += `${String(offset).padStart(10, '0')} 00000 n \n`
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return Buffer.from(out, 'latin1')
}
