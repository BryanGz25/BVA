import type { CrmRow } from './crm'

/**
 * Lo que hace cada agente, en forma de vista: la agenda de la semana (citas), la antigüedad de lo que
 * le deben (cobros), el nivel de existencias (inventario), las publicaciones por etapa (redes), sus
 * imágenes (multimedia) y lo que el asistente sabe del catálogo (base de conocimiento). Funciones puras
 * sobre las filas del CRM.
 */

const ZONE = 'America/Costa_Rica'
const DAY_MS = 86_400_000

const text = (row: CrmRow, key: string) => (row[key] === null || row[key] === undefined ? '' : String(row[key]))
const dayKey = (date: Date, timeZone: string) => date.toLocaleDateString('en-CA', { timeZone })

export type AgendaItem = {
  id: CrmRow['id']
  time: string
  customer: string
  service: string
  staff: string
  status: string
  /** Sin teléfono el agente no puede confirmarla por WhatsApp. */
  noPhone: boolean
  /** La agendó el bot y espera que alguien la apruebe. */
  awaiting: boolean
}
export type AgendaDay = { key: string; weekday: string; day: string; today: boolean; items: AgendaItem[] }

/** Siete días desde hoy, cada uno con sus citas en orden de hora. Las anuladas no se muestran. */
export function agendaWeek(rows: readonly CrmRow[], now = new Date(), timeZone = ZONE): AgendaDay[] {
  const todayKey = dayKey(now, timeZone)
  const days: AgendaDay[] = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(now.getTime() + i * DAY_MS)
    return {
      key: dayKey(date, timeZone),
      weekday: date.toLocaleDateString('es-CR', { weekday: 'short', timeZone }).replace('.', ''),
      day: date.toLocaleDateString('es-CR', { day: 'numeric', month: 'short', timeZone }).replace('.', ''),
      today: i === 0,
      items: [],
    }
  })
  const byKey = new Map(days.map((d) => [d.key, d]))
  const sorted = [...rows].sort((a, b) => text(a, 'startsAt').localeCompare(text(b, 'startsAt')))
  for (const row of sorted) {
    const start = new Date(text(row, 'startsAt'))
    if (Number.isNaN(start.getTime()) || row['status'] === 'cancelled') continue
    const target = byKey.get(dayKey(start, timeZone))
    if (!target || target.key < todayKey) continue
    target.items.push({
      id: row.id,
      time: start.toLocaleTimeString('es-CR', { hour: 'numeric', minute: '2-digit', timeZone }),
      customer: text(row, 'customer'),
      service: text(row, 'service'),
      staff: text(row, 'staff'),
      status: text(row, 'status'),
      noPhone: !text(row, 'customerPhone'),
      awaiting: row['status'] === 'scheduled' && Boolean(row['approvalUntil']),
    })
  }
  return days
}

/** Resumen de la semana para la línea de arriba: cuántas citas y cuántas necesitan algo de usted. */
export function agendaSummary(days: readonly AgendaDay[]) {
  const items = days.flatMap((d) => d.items)
  return { total: items.length, noPhone: items.filter((i) => i.noPhone).length, awaiting: items.filter((i) => i.awaiting).length }
}

/** Tono con que el agente escribe según el atraso: amable hasta 30 días, firme hasta 60, formal después. */
export type DebtTone = 'soft' | 'firm' | 'formal'
export type DebtItem = { id: CrmRow['id']; customer: string; number: string; balance: number; days: number; tone: DebtTone; share: number }

const toneOf = (days: number): DebtTone => (days > 60 ? 'formal' : days > 30 ? 'firm' : 'soft')

/** Cuentas vencidas de la más atrasada a la menos, con su parte del total (para la barra). */
export function debtAging(rows: readonly CrmRow[], now = new Date(), timeZone = ZONE) {
  const today = Date.parse(`${dayKey(now, timeZone)}T00:00:00Z`)
  const items = rows
    .map((row) => {
      const due = Date.parse(`${text(row, 'dueDate').slice(0, 10)}T00:00:00Z`)
      const days = Number.isNaN(due) ? 0 : Math.max(0, Math.round((today - due) / DAY_MS))
      const balance = Number(row['balance'] ?? row['amount'] ?? 0) || 0
      return { id: row.id, customer: text(row, 'customer'), number: text(row, 'number'), balance, days, tone: toneOf(days), share: 0 }
    })
    .filter((item) => item.balance > 0)
    .sort((a, b) => b.days - a.days)
  const total = items.reduce((sum, item) => sum + item.balance, 0)
  const largest = Math.max(1, ...items.map((item) => item.balance))
  return { total, items: items.map((item) => ({ ...item, share: item.balance / largest })) }
}

/** Existencias: lo que se acaba primero arriba. `level` va de 0 a 1 contra un tope de 10 unidades. */
export type StockItem = { id: CrmRow['id']; name: string; sku: string; stock: number; level: number; out: boolean }
export function stockLevels(rows: readonly CrmRow[], ceiling = 10): StockItem[] {
  return rows
    .map((row) => {
      const stock = Math.max(0, Number(row['stock'] ?? 0) || 0)
      return { id: row.id, name: text(row, 'name'), sku: text(row, 'sku'), stock, level: Math.min(stock / ceiling, 1), out: stock === 0 }
    })
    .sort((a, b) => a.stock - b.stock)
}

/** Redes: el camino de cada publicación, de borrador a aprobada. Las aprobadas, por fecha de salida. */
export const POST_STAGES = ['draft', 'in_review', 'approved', 'rejected'] as const
export type PostStage = (typeof POST_STAGES)[number]
export type PostCard = { id: CrmRow['id']; title: string; network: string; when: string; time: number }
export type PostColumn = { stage: PostStage; items: PostCard[] }

export function postBoard(rows: readonly CrmRow[], timeZone = ZONE): PostColumn[] {
  const cards = (stage: PostStage) =>
    rows
      .filter((row) => row['status'] === stage)
      .map((row) => {
        const at = new Date(text(row, 'scheduledFor'))
        const valid = Boolean(row['scheduledFor']) && !Number.isNaN(at.getTime())
        return {
          id: row.id,
          title: text(row, 'title'),
          network: text(row, 'network'),
          when: valid ? at.toLocaleString('es-CR', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone }) : '',
          time: valid ? at.getTime() : Number.POSITIVE_INFINITY,
        }
      })
      .sort((a, b) => a.time - b.time)
  return POST_STAGES.map((stage) => ({ stage, items: cards(stage) }))
}

/** Multimedia: qué publicaciones ya tienen imagen o video y cuáles no (esas primero). Las rechazadas no cuentan. */
export type MediaKind = 'image' | 'video' | 'none'
export type MediaCard = { id: CrmRow['id']; title: string; network: string; status: string; kind: MediaKind }

const VIDEO = /\.(mp4|mov|webm|m4v)(\?|$)|youtube\.com|youtu\.be|vimeo\.com|tiktok\.com/i

export function mediaGallery(rows: readonly CrmRow[]) {
  const items: MediaCard[] = rows
    .filter((row) => row['status'] !== 'rejected')
    .map((row) => {
      const url = text(row, 'mediaUrl').trim()
      const kind: MediaKind = !url ? 'none' : VIDEO.test(url) ? 'video' : 'image'
      return { id: row.id, title: text(row, 'title'), network: text(row, 'network'), status: text(row, 'status'), kind }
    })
    .sort((a, b) => Number(b.kind === 'none') - Number(a.kind === 'none'))
  return { items, missing: items.filter((item) => item.kind === 'none').length }
}

/**
 * Base de conocimiento: el asistente responde solo con el catálogo. Un producto o servicio sin precio
 * o sin descripción es una pregunta que no podrá contestar bien; esos van primero.
 */
export type KnowledgeGap = 'price' | 'description'
export type KnowledgeItem = { id: CrmRow['id']; name: string; gaps: KnowledgeGap[] }

export function knowledgeReadiness(rows: readonly CrmRow[]) {
  const items: KnowledgeItem[] = rows
    .map((row) => {
      const gaps: KnowledgeGap[] = []
      if (!(Number(row['price']) > 0)) gaps.push('price')
      if (text(row, 'description').trim().length < 12) gaps.push('description')
      return { id: row.id, name: text(row, 'name'), gaps }
    })
    .sort((a, b) => b.gaps.length - a.gaps.length)
  const ready = items.filter((item) => item.gaps.length === 0).length
  return { items, ready, total: items.length, share: items.length ? ready / items.length : 0 }
}
