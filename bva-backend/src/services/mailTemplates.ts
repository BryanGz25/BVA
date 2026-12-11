/**
 * Formato de los correos de BVA: marco con la marca, título, párrafos, tabla de datos, imagen,
 * botón y pie. Estilos en línea y tablas, porque los programas de correo ignoran <style> y el CSS
 * externo. Todo valor se escapa: ningún dato del cliente puede inyectar HTML.
 */

const BRAND = { ink: '#0A0A0B', blue: '#2F5BFF', paper: '#F4F4F5', white: '#FFFFFF', muted: '#6B7280', line: '#E4E4E7' }
const FONT = 'Inter,Arial,Helvetica,sans-serif'
const TITLE_FONT = 'Sora,Arial,Helvetica,sans-serif'
const SIGNATURE = 'BVA Business Solutions'
const DEFAULT_FOOTER = 'Este correo fue enviado automáticamente por BVA Business Solutions.'

export const escapeHtml = (value: unknown): string =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

/** Fila de la tabla de datos. Las vacías no se muestran. */
export type MailDetail = readonly [label: string, value: string | number | null | undefined]

export type MailContent = {
  title: string
  greeting?: string
  paragraphs: readonly string[]
  list?: readonly string[]
  details?: readonly MailDetail[]
  /** Vista previa: solo se muestra si es una URL https pública. */
  imageUrl?: string | null
  imageAlt?: string
  action?: { label: string; url: string }
  closing?: readonly string[]
  footer?: string
}

export type RenderedMail = { html: string; text: string }

/** URL http(s) válida, o null. Las imágenes exigen https para verse en Gmail y Outlook. */
function safeUrl(url: string | null | undefined, httpsOnly = false): string | null {
  if (!url) return null
  try {
    const parsed = new URL(url)
    const allowed = httpsOnly ? ['https:'] : ['https:', 'http:']
    return allowed.includes(parsed.protocol) ? parsed.href : null
  } catch {
    return null
  }
}

const filled = (details: readonly MailDetail[] = []) =>
  details.filter(([, value]) => value !== undefined && value !== null && value !== '')

const paragraph = (text: string, margin = '0 0 16px') =>
  `<p style="margin:${margin};font-size:15px;line-height:1.6">${escapeHtml(text)}</p>`

function detailsTable(details: readonly MailDetail[]): string {
  const rows = filled(details)
  if (!rows.length) return ''
  const cells = rows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:8px 0;width:150px;color:${BRAND.muted};border-bottom:1px solid ${BRAND.line};vertical-align:top">${escapeHtml(label)}</td>` +
        `<td style="padding:8px 0;border-bottom:1px solid ${BRAND.line};vertical-align:top">${escapeHtml(value)}</td></tr>`,
    )
    .join('')
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px;font-size:14px;border-collapse:collapse">${cells}</table>`
}

function bulletList(items: readonly string[] = []): string {
  if (!items.length) return ''
  const lis = items.map((item) => `<li style="margin:0 0 6px">${escapeHtml(item)}</li>`).join('')
  return `<ul style="margin:0 0 16px;padding-left:20px;font-size:15px;line-height:1.6">${lis}</ul>`
}

function image(url: string | null | undefined, alt: string): string {
  const src = safeUrl(url, true)
  if (!src) return ''
  return `<p style="margin:0 0 16px"><img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" width="300" style="display:block;max-width:100%;height:auto;border-radius:8px;border:1px solid ${BRAND.line}"></p>`
}

function button(action: MailContent['action']): string {
  const href = safeUrl(action?.url)
  if (!action || !href) return ''
  return (
    `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 20px"><tr>` +
    `<td style="background:${BRAND.blue};border-radius:8px"><a href="${escapeHtml(href)}" style="display:inline-block;padding:12px 22px;color:${BRAND.white};font-size:15px;font-weight:bold;text-decoration:none">${escapeHtml(action.label)}</a></td>` +
    `</tr></table>` +
    `<p style="margin:0 0 16px;font-size:12px;color:${BRAND.muted};word-break:break-all">Si el botón no abre, copie este enlace: ${escapeHtml(href)}</p>`
  )
}

function frame(title: string, body: string, footer: string): string {
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;padding:0;background:${BRAND.paper};font-family:${FONT};color:${BRAND.ink}">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND.paper}">
    <tr><td align="center" style="padding:24px 12px">
      <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="width:100%;max-width:560px;background:${BRAND.white};border-radius:12px;border-collapse:separate">
        <tr><td style="background:${BRAND.ink};border-radius:12px 12px 0 0;padding:20px 28px;font-family:${TITLE_FONT};font-size:20px;font-weight:bold;color:${BRAND.white}">BVA<span style="color:${BRAND.blue}">.</span> <span style="font-size:13px;font-weight:normal;color:#A1A1AA">Business Solutions</span></td></tr>
        <tr><td style="padding:28px;word-break:break-word;overflow-wrap:anywhere">
          <h1 style="margin:0 0 16px;font-family:${TITLE_FONT};font-size:21px;line-height:1.3">${escapeHtml(title)}</h1>
          ${body}
        </td></tr>
        <tr><td style="padding:16px 28px;background:#FAFAFA;border-top:1px solid ${BRAND.line};border-radius:0 0 12px 12px;word-break:break-word;overflow-wrap:anywhere;color:${BRAND.muted};font-size:12px;line-height:1.5">${escapeHtml(footer)}</td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`
}

/** Arma el correo en HTML (con el formato de BVA) y su versión en texto plano. */
export function renderMail(content: MailContent): RenderedMail {
  const closing = content.closing ?? [SIGNATURE]
  const body = [
    content.greeting ? paragraph(content.greeting) : '',
    ...content.paragraphs.map((text) => paragraph(text)),
    bulletList(content.list),
    detailsTable(content.details ?? []),
    image(content.imageUrl, content.imageAlt ?? 'Vista previa'),
    button(content.action),
    ...closing.map((text, index) => paragraph(text, index === closing.length - 1 ? '0' : '0 0 8px')),
  ].join('\n          ')

  const action = content.action && safeUrl(content.action.url)
  const text = [
    ...(content.greeting ? [content.greeting, ''] : []),
    ...content.paragraphs.flatMap((line) => [line, '']),
    ...(content.list?.length ? [...content.list.map((item) => `- ${item}`), ''] : []),
    ...(filled(content.details).length ? [...filled(content.details).map(([label, value]) => `${label}: ${value}`), ''] : []),
    ...(action ? [`${content.action!.label}: ${action}`, ''] : []),
    ...closing,
  ].join('\n')

  return { html: frame(content.title, body, content.footer ?? DEFAULT_FOOTER), text }
}

const URL_LINE = /^https?:\/\/\S+$/

/**
 * HTML con el formato de BVA para un correo escrito en texto plano: cada bloque es un párrafo,
 * las líneas «- …» una lista y una línea que es solo un enlace, un botón.
 */
export function plainTextHtml(subject: string, text: string): string {
  const blocks = text.replace(/\r\n/g, '\n').split(/\n{2,}/).map((block) => block.split('\n').filter(Boolean)).filter((lines) => lines.length)
  const body = blocks
    .map((lines) => {
      if (lines.every((line) => line.startsWith('- '))) return bulletList(lines.map((line) => line.slice(2)))
      if (lines.length === 1 && URL_LINE.test(lines[0])) return button({ label: 'Abrir enlace', url: lines[0] })
      const html = lines.map((line) => escapeHtml(line)).join('<br>')
      return `<p style="margin:0 0 16px;font-size:15px;line-height:1.6">${html}</p>`
    })
    .join('\n          ')
  return frame(subject, body, DEFAULT_FOOTER)
}
