import { agentLiveDemo as t } from '../content/es'

/**
 * Convierte el resultado de un agente (JSON) en bloques que la demostración sabe dibujar: burbujas
 * de chat, cifras, listas, tarjetas, barras. Cada agente tiene su traductor. Lo que la IA entregue
 * se lee con cuidado (un campo que falta o viene raro se salta), porque en vivo la forma no está
 * garantizada. Funciones puras.
 */

export type Tone = 'good' | 'warn' | 'bad' | 'info' | 'neutral'
export type DemoCard = {
  title: string
  subtitle: string | null
  badge: { text: string; tone: Tone } | null
  lines: string[]
  /** Texto listo para enviar: se dibuja como mensaje y se puede copiar. */
  quote: string | null
  ordered: boolean
}
export type DemoBlock =
  | { kind: 'text'; label: string | null; text: string }
  | { kind: 'notice'; tone: Tone; text: string }
  | { kind: 'bubbles'; bubbles: { from: 'cliente' | 'empresa'; text: string }[] }
  | { kind: 'fields'; label: string; fields: { label: string; value: string }[] }
  | { kind: 'table'; label: string; head: string[]; rows: string[][] }
  | { kind: 'kpis'; items: { label: string; value: string; tone: Tone }[] }
  | { kind: 'list'; label: string; items: string[]; tone: Tone }
  | { kind: 'chips'; label: string; items: { text: string; tone: Tone }[] }
  | { kind: 'cards'; label: string; cards: DemoCard[] }
  | { kind: 'bars'; label: string; bars: { label: string; value: number; caption: string }[] }

/** Una ejecución lista para mostrar, venga de la IA en vivo o de los datos de prueba. */
export type DemoRunView = {
  source: 'vivo' | 'ejemplo'
  result: 'ok' | 'revisar'
  output: Record<string, unknown>
  reviewReason: string | null
  tools: string[]
  durationMs: number | null
  tokens: number | null
}

export type ViewContext = { request: string }

/** Clases de cada tono (completas, para que Tailwind las encuentre). */
export const TONE_CLASSES: Record<Tone, { chip: string; box: string; bar: string }> = {
  good: { chip: 'bg-[rgba(15,118,110,0.12)] text-success', box: 'border-[rgba(15,118,110,0.35)] bg-[rgba(15,118,110,0.06)] text-success', bar: 'bg-success' },
  warn: { chip: 'bg-[rgba(180,83,9,0.12)] text-warning', box: 'border-[rgba(180,83,9,0.35)] bg-[rgba(180,83,9,0.07)] text-warning', bar: 'bg-warning' },
  bad: { chip: 'bg-[rgba(196,35,31,0.1)] text-error', box: 'border-[rgba(196,35,31,0.35)] bg-[rgba(196,35,31,0.06)] text-error', bar: 'bg-error' },
  info: { chip: 'bg-[rgba(47,91,255,0.1)] text-blue-strong', box: 'border-[rgba(47,91,255,0.3)] bg-[rgba(47,91,255,0.06)] text-blue-strong', bar: 'bg-blue' },
  neutral: { chip: 'bg-mist text-muted', box: 'border-line bg-mist text-muted', bar: 'bg-muted' },
}

/* ───────── Lectura cuidadosa del JSON ───────── */

type Rec = Record<string, unknown>
const isRec = (value: unknown): value is Rec => Boolean(value) && typeof value === 'object' && !Array.isArray(value)
const str = (value: unknown): string => (typeof value === 'string' ? value.trim() : typeof value === 'number' ? String(value) : '')
const num = (value: unknown): number | null => {
  const n = typeof value === 'string' && value.trim() !== '' ? Number(value) : value
  return typeof n === 'number' && Number.isFinite(n) ? n : null
}
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : [])
const strings = (value: unknown): string[] => list(value).map(str).filter(Boolean)
const recs = (value: unknown): Rec[] => list(value).filter(isRec)
const rec = (value: unknown): Rec => (isRec(value) ? value : {})

/** 1234567.5 → "1 234 567,5" (espacio como separador de miles, coma decimal). */
export const group = (value: number, decimals = 0): string => {
  const [whole = '0', fraction] = Math.abs(value).toFixed(decimals).split('.')
  const body = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + (fraction ? `,${fraction}` : '')
  return value < 0 ? `-${body}` : body
}
const money = (value: number | null, currency = 'CRC'): string =>
  value === null ? '—' : `${currency.toUpperCase() === 'USD' ? '$' : '₡'}${group(value, Number.isInteger(value) ? 0 : 2)}`

/** Hora de Costa Rica (24 h) de un instante ISO. */
export const clockCR = (iso: unknown): string => {
  const date = new Date(str(iso))
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleTimeString('es-CR', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Costa_Rica' })
}

const text = (label: string | null, value: unknown): DemoBlock[] => (str(value) ? [{ kind: 'text', label, text: str(value) }] : [])
const bullets = (label: string, value: unknown, tone: Tone): DemoBlock[] => (strings(value).length ? [{ kind: 'list', label, items: strings(value), tone }] : [])
const notice = (tone: Tone, message: string): DemoBlock => ({ kind: 'notice', tone, text: message })
const card = (title: string, extra: Partial<DemoCard> = {}): DemoCard => ({ title, subtitle: null, badge: null, lines: [], quote: null, ordered: false, ...extra })

/* ───────── Un traductor por agente ───────── */

function support(out: Rec, ctx: ViewContext): DemoBlock[] {
  const reply = str(out['respuesta'])
  if (!reply) return []
  const intent = str(out['intencion'])
  const blocks: DemoBlock[] = [{ kind: 'bubbles', bubbles: [{ from: 'cliente', text: ctx.request }, { from: 'empresa', text: reply }] }]
  if (intent) blocks.push({ kind: 'chips', label: t.view.intent, items: [{ text: t.view.intents[intent] ?? intent, tone: intent === 'queja' ? 'bad' : 'info' }] })
  if (out['escalar'] === true) blocks.push(notice('warn', t.view.escalated(str(out['motivoEscalamiento']) || '—')))
  if (str(out['prospectoId'])) blocks.push(notice('good', t.view.leadSaved(str(out['prospectoId']))))
  return blocks
}

function invoice(out: Rec): DemoBlock[] {
  if (out['esFactura'] === false) return [notice('warn', t.view.notInvoice), ...text(t.view.notes, out['observaciones'])]
  const currency = str(out['moneda']) || 'CRC'
  const supplier = rec(out['proveedor'])
  const fields = [
    [t.view.supplier, str(supplier['nombre'])],
    [t.view.taxId, str(supplier['identificacion'])],
    [t.view.number, str(out['numero'])],
    [t.view.date, str(out['fecha'])],
    [t.view.currency, currency.toUpperCase()],
    [t.view.key, str(out['clave'])],
  ].filter(([, value]) => value).map(([label, value]) => ({ label: label as string, value: value as string }))
  const lines = recs(out['lineas']).map((l) => [str(l['descripcion']), group(num(l['cantidad']) ?? 0, 0), money(num(l['precioUnitario']), currency), money(num(l['total']), currency)])
  const [subtotal, tax, total] = [num(out['subtotal']), num(out['impuesto']), num(out['total'])]
  const blocks: DemoBlock[] = [{ kind: 'fields', label: t.view.invoice, fields }]
  if (lines.length) blocks.push({ kind: 'table', label: t.view.lines, head: [...t.view.lineHead], rows: lines })
  if (subtotal !== null && tax !== null && total !== null) {
    const expected = Math.round((subtotal + tax) * 100) / 100
    const fits = Math.abs(expected - total) < 0.01
    blocks.push(
      { kind: 'kpis', items: [{ label: t.view.subtotal, value: money(subtotal, currency), tone: 'neutral' }, { label: t.view.tax, value: money(tax, currency), tone: 'neutral' }, { label: t.view.total, value: money(total, currency), tone: fits ? 'good' : 'warn' }] },
      notice(fits ? 'good' : 'warn', fits ? t.view.amountsMatch(money(total, currency)) : t.view.amountsDiffer(money(expected, currency), money(total, currency))),
    )
  }
  return [...blocks, ...text(t.view.notes, out['observaciones'])]
}

function accounting(out: Rec): DemoBlock[] {
  const [income, taxes, orders] = [num(out['ingresos']), num(out['impuestos']), num(out['pedidos'])]
  const kpis = [
    income !== null && { label: t.view.income, value: money(income), tone: 'good' as Tone },
    taxes !== null && { label: t.view.taxes, value: money(taxes), tone: 'neutral' as Tone },
    orders !== null && { label: t.view.orders, value: group(orders), tone: 'neutral' as Tone },
  ].filter((item): item is { label: string; value: string; tone: Tone } => item !== false)
  return [...(kpis.length ? [{ kind: 'kpis' as const, items: kpis }] : []), ...text(t.view.summary, out['resumen']), ...bullets(t.view.alerts, out['alertas'], 'warn'), ...bullets(t.view.recommendations, out['recomendaciones'], 'info')]
}

function hr(out: Rec): DemoBlock[] {
  const articles = strings(out['articulos']).map((a) => ({ text: a, tone: 'info' as Tone }))
  return [
    ...text(t.view.answer, out['respuesta']),
    ...(articles.length ? [{ kind: 'chips' as const, label: t.view.articles, items: articles }] : []),
    ...bullets(t.view.actions, out['accionesSugeridas'], 'info'),
    ...(out['requiereAbogado'] === true ? [notice('warn', t.view.lawyer)] : []),
  ]
}

/** Las cifras de dinero del analista llegan como texto ("3150000.00"): se les pone el símbolo. */
const isMoneyMetric = (name: string) => /^(ventas|impuestos|ticket)/i.test(name)

function analytics(out: Rec): DemoBlock[] {
  const items = recs(out['metricas']).flatMap((m) => {
    const [name, raw] = [str(m['nombre']), str(m['valor'])]
    const value = isMoneyMetric(name) && num(raw) !== null ? money(num(raw)) : raw
    return name && value ? [{ label: name, value, tone: 'neutral' as Tone }] : []
  })
  return [
    ...text(t.view.summary, out['resumen']),
    ...(items.length ? [{ kind: 'kpis' as const, items }] : []),
    ...bullets(t.view.findings, out['hallazgos'], 'info'),
    ...bullets(t.view.recommendations, out['recomendaciones'], 'good'),
  ]
}

const LEVEL_TONE: Record<string, Tone> = { alto: 'bad', medio: 'warn', bajo: 'good' }

function compliance(out: Rec): DemoBlock[] {
  const risks = recs(out['riesgos']).map((r) => card(str(r['descripcion']), { badge: { text: t.view.levels[str(r['nivel'])] ?? str(r['nivel']), tone: LEVEL_TONE[str(r['nivel'])] ?? 'neutral' } }))
  const refs = strings(out['referencias']).map((text) => ({ text, tone: 'neutral' as Tone }))
  return [
    ...text(t.view.answer, out['respuesta']),
    ...(risks.length ? [{ kind: 'cards' as const, label: t.view.risks, cards: risks }] : []),
    ...(refs.length ? [{ kind: 'chips' as const, label: t.view.references, items: refs }] : []),
    ...(out['requiereRevisionLegal'] === true ? [notice('warn', t.view.legalReview)] : []),
  ]
}

const PRIORITY_TONE: Record<string, Tone> = { alta: 'bad', media: 'warn', baja: 'neutral' }

function sales(out: Rec): DemoBlock[] {
  const cards = recs(out['seguimientos']).map((f) =>
    card(str(f['nombre']), { badge: { text: t.view.priorities[str(f['prioridad'])] ?? str(f['prioridad']), tone: PRIORITY_TONE[str(f['prioridad'])] ?? 'neutral' }, lines: [`${t.view.nextStep}: ${str(f['siguientePaso'])}`], quote: str(f['mensaje']) || null }),
  )
  return [...text(t.view.summary, out['resumen']), ...(cards.length ? [{ kind: 'cards' as const, label: t.view.followUps, cards }] : [])]
}

function bookings(out: Rec): DemoBlock[] {
  const bars = recs(out['propiedades']).map((p) => ({ label: str(p['nombre']), value: Math.max(0, Math.min(100, num(p['ocupacion']) ?? 0)), caption: str(p['comentario']) }))
  const promos = recs(out['promociones']).map((p) => card(str(p['titulo']), { subtitle: str(p['publico']) ? `${t.view.audience}: ${str(p['publico'])}` : null, lines: [str(p['detalle'])].filter(Boolean) }))
  return [
    ...text(t.view.summary, out['resumen']),
    ...(bars.length ? [{ kind: 'bars' as const, label: t.view.occupancy, bars }] : []),
    ...bullets(t.view.gaps, out['huecos'], 'warn'),
    ...(promos.length ? [{ kind: 'cards' as const, label: t.view.promotions, cards: promos }] : []),
  ]
}

function logistics(out: Rec): DemoBlock[] {
  const routes = recs(out['rutas']).map((r, index) => {
    const stops = recs(r['paradas']).map((p) => `${clockCR(p['desde'])} · ${str(p['destino'])}${str(p['zona']) ? ` (${str(p['zona'])})` : ''}`.replace(/^ · /, ''))
    return card(t.view.route(index + 1, str(r['camion'])), {
      subtitle: t.view.routeLoad(str(r['conductor']), group(num(r['cargaKg']) ?? 0)),
      lines: stops.length ? stops : strings(r['despachos']),
      ordered: true,
      quote: null,
    })
  })
  const loose = recs(out['sinAsignar']).map((u) => `${str(u['referencia']) || str(u['despachoId'])}: ${str(u['motivo'])}`)
  return [
    ...text(t.view.summary, out['resumen']),
    ...(routes.length ? [{ kind: 'cards' as const, label: t.view.routes, cards: routes }] : []),
    ...(loose.length ? [{ kind: 'list' as const, label: t.view.unassigned, items: loose, tone: 'bad' as Tone }] : []),
    ...bullets(t.view.alerts, out['alertas'], 'warn'),
  ]
}

function clients(out: Rec): DemoBlock[] {
  const cards = recs(out['clientes']).map((c) =>
    card(str(c['empresa']), { badge: { text: t.view.levels[str(c['riesgo'])] ?? str(c['riesgo']), tone: LEVEL_TONE[str(c['riesgo'])] ?? 'neutral' }, lines: [str(c['motivo']), str(c['accion']) && `${t.view.nextStep}: ${str(c['accion'])}`].filter(Boolean) as string[] }),
  )
  return [...text(t.view.summary, out['resumen']), ...(cards.length ? [{ kind: 'cards' as const, label: t.view.clients, cards }] : [])]
}

const VIEWS: Record<string, (out: Rec, ctx: ViewContext) => DemoBlock[]> = {
  atencion: support,
  facturas: invoice,
  contable: accounting,
  rrhh: hr,
  analista: analytics,
  cumplimiento: compliance,
  ventas: sales,
  reservas: bookings,
  logistica: logistics,
  seguimiento: clients,
}

/** Bloques para dibujar el resultado de un agente; vacío si no se pudo leer (la página muestra el JSON). */
export function describeDemo(agent: string, output: unknown, ctx: ViewContext): DemoBlock[] {
  return isRec(output) ? (VIEWS[agent]?.(output, ctx) ?? []) : []
}

/** Pasos que se muestran mientras el agente trabaja: solicitud, cada herramienta que usó, revisión y entrega. */
export function stepLabels(tools: readonly string[]): string[] {
  const used = [...new Set(tools)].filter((name) => name !== 'entregar_resultado').map((name) => t.tools[name] ?? name)
  return [t.steps.read, ...used, t.steps.verify, t.steps.deliver]
}

export type NoticeKey = keyof typeof t.notices

/** Por qué la ejecución en vivo no se pudo: decide el aviso que acompaña al resultado de ejemplo. */
export function noticeFor(error: unknown): NoticeKey {
  const code = isRec(error) ? str(error['code']) : ''
  const status = isRec(error) ? num(error['status']) : null
  if (code === 'demo_busy') return 'busy'
  if (code === 'demo_daily_cap' || status === 429) return 'limit'
  if (code === 'demo_off') return 'off'
  return 'failed'
}
