/**
 * Convierte la salida de un agente (JSON) en secciones legibles: párrafos, cifras, listas y tarjetas.
 * Sirve para los 16 agentes sin una vista por agente: se apoya en la forma de los datos y en las
 * etiquetas de `content/es.ts`. Funciones puras.
 */
export type OutputField = { label: string; text: string; copy: boolean }
export type OutputCard = { title: string | null; fields: OutputField[] }
/** Una sección del resultado. Según `kind` se usa text (text/value), items (list) o cards (cards). */
export type OutputSection = { kind: 'text' | 'value' | 'list' | 'cards'; label: string; text: string; copy: boolean; items: string[]; cards: OutputCard[] }

export type OutputLabels = {
  /** Etiqueta por clave (respuesta → Respuesta). Sin etiqueta, se separa la clave en palabras. */
  keys: Readonly<Record<string, string>>
  yes: string
  no: string
  none: string
}

/** Textos que la empresa suele copiar para enviarlos o publicarlos. */
const COPY_KEYS = new Set(['mensaje', 'respuesta', 'texto', 'guion', 'promptImagen', 'llamadoAccion', 'siguientePaso'])
/** Montos: se muestran con separador de miles y dos decimales. */
const MONEY_KEYS = new Set(['ingresos', 'impuestos', 'totalVencidoCRC', 'subtotal', 'impuesto', 'total', 'saldo', 'precioUnitario'])
/** Campo que da nombre a una tarjeta (el primero que exista). */
const TITLE_KEYS = ['cliente', 'nombre', 'empresa', 'producto', 'titulo', 'red', 'camion', 'descripcion', 'cuentaId', 'citaId', 'prospectoId']

const isRecord = (value: unknown): value is Record<string, unknown> => Boolean(value && typeof value === 'object' && !Array.isArray(value))

/** camelCase → "Camel case" para claves sin etiqueta. */
export const humanize = (key: string) => {
  const words = key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ').toLowerCase()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

const labelOf = (key: string, labels: OutputLabels) => labels.keys[key] ?? humanize(key)

export const formatNumber = (value: number, money = false) =>
  value.toLocaleString('es-CR', money ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumFractionDigits: 2 })

/** Un valor cualquiera como texto de una línea (dentro de una tarjeta). */
function inline(key: string, value: unknown, labels: OutputLabels): string {
  if (value === null || value === undefined || value === '') return labels.none
  if (typeof value === 'boolean') return value ? labels.yes : labels.no
  if (typeof value === 'number') return formatNumber(value, MONEY_KEYS.has(key))
  if (Array.isArray(value)) return value.length ? value.map((item) => inline(key, item, labels)).join(', ') : labels.none
  if (isRecord(value)) {
    return Object.entries(value)
      .filter(([, v]) => v !== null && v !== undefined && v !== '')
      .map(([k, v]) => `${labelOf(k, labels)}: ${inline(k, v, labels)}`)
      .join(' · ')
  }
  return String(value)
}

function card(item: unknown, labels: OutputLabels): OutputCard {
  if (!isRecord(item)) return { title: null, fields: [{ label: '', text: inline('', item, labels), copy: false }] }
  const titleKey = TITLE_KEYS.find((key) => typeof item[key] === 'string' && item[key])
  const fields = Object.entries(item)
    .filter(([key, value]) => key !== titleKey && value !== null && value !== undefined)
    .map(([key, value]) => ({ label: labelOf(key, labels), text: inline(key, value, labels), copy: COPY_KEYS.has(key) && typeof value === 'string' }))
  return { title: titleKey ? String(item[titleKey]) : null, fields }
}

export function describeOutput(output: unknown, labels: OutputLabels): OutputSection[] {
  if (!isRecord(output)) {
    return output === null || output === undefined ? [] : [{ kind: 'text', label: '', text: String(output), copy: false, items: [], cards: [] }]
  }
  const sections: OutputSection[] = []
  const add = (section: Partial<OutputSection> & Pick<OutputSection, 'kind' | 'label'>) =>
    sections.push({ text: '', copy: false, items: [], cards: [], ...section })
  for (const [key, value] of Object.entries(output)) {
    if (value === null || value === undefined) continue
    const label = labelOf(key, labels)
    if (typeof value === 'string') add({ kind: 'text', label, text: value, copy: COPY_KEYS.has(key) })
    else if (typeof value === 'number' || typeof value === 'boolean') add({ kind: 'value', label, text: inline(key, value, labels) })
    else if (Array.isArray(value) && value.some(isRecord)) add({ kind: 'cards', label, cards: value.map((item) => card(item, labels)) })
    else if (Array.isArray(value)) add({ kind: 'list', label, items: value.length ? value.map((item) => inline(key, item, labels)) : [labels.none] })
    else add({ kind: 'cards', label, cards: [card(value, labels)] })
  }
  return sections
}
