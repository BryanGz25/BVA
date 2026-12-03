/** Funciones puras de la tarjeta de acceso en vivo (ingreso y registro). */
import { login } from '../content/es'
import type { Sector } from '../services/accountService'
import type { SubmitStatus } from '../hooks/useSubmit'

const { pass } = login

/** Lo que la tarjeta muestra: se calcula a partir de lo que la persona va escribiendo. */
export type PassView = {
  host: string
  slug: string
  title: string
  person: string
  color: string
  filled: number
  total: number
  status: PassStatus
  badge?: string
}

type LoginInput = {
  values: { tenant: string; email: string; password: string }
  audience: 'client' | 'bva'
  status: SubmitStatus
}

/** Tarjeta del ingreso: el cliente ve la dirección de su panel; el equipo de BVA, la del admin. */
export function loginPass({ values, audience, status }: LoginInput): PassView {
  const slug = values.tenant.trim().toLowerCase()
  const fields = audience === 'bva' ? [values.email, values.password] : [slug, values.email, values.password]
  const filled = countFilled(fields)
  return {
    host: audience === 'bva' ? pass.bvaHost : pass.host,
    slug: audience === 'bva' ? '' : slug,
    title: audience === 'bva' ? pass.bvaName : slugTitle(slug) || pass.placeholderName,
    person: values.email.trim() || pass.person,
    color: audience === 'bva' ? '#7a95ff' : '#2f5bff',
    filled,
    total: fields.length,
    status: passStatus(status, filled, fields.length),
  }
}

type RegisterInput = {
  values: { companyName: string; slug: string; sector: Sector; fullName: string; email: string; password: string; terms: boolean; privacy: boolean }
  status: SubmitStatus
  created: boolean
}

/** Tarjeta del registro: toma el nombre, el color del sector y el dueño mientras se escriben. */
export function registerPass({ values, status, created }: RegisterInput): PassView {
  const fields = [values.companyName, values.slug, values.fullName, values.email, values.password, values.terms && values.privacy]
  const filled = countFilled(fields)
  return {
    host: pass.host,
    slug: values.slug,
    title: values.companyName.trim() || pass.placeholderName,
    person: values.fullName.trim() || values.email.trim() || pass.person,
    color: SECTOR_COLORS[values.sector],
    filled,
    total: fields.length,
    status: created ? 'ok' : passStatus(status, filled, fields.length),
    badge: pass.trial,
  }
}

export type PassStatus = 'idle' | 'ready' | 'sending' | 'ok' | 'error'

/** Color de la tarjeta según el sector: así el registro se siente del negocio desde el primer dato. */
export const SECTOR_COLORS: Readonly<Record<Sector, string>> = {
  services: '#2f5bff',
  health: '#0f9f8f',
  tourism: '#16a34a',
  ecommerce: '#e4572e',
  other: '#8b5cf6',
}

/** Palabras que no aportan a las iniciales («Panadería El Sol» -> "PS", no "PE"). */
const SMALL_WORDS = new Set(['el', 'la', 'los', 'las', 'de', 'del', 'y', 'e'])

/** «Panadería El Sol» -> "PS"; "cafe-la-esquina" -> "CE"; vacío -> "". */
export function passInitials(text: string): string {
  const all = text
    .trim()
    .split(/[\s\-_.@]+/)
    .filter(Boolean)
  const meaningful = all.filter((w) => !SMALL_WORDS.has(w.toLowerCase()))
  const words = meaningful.length ? meaningful : all
  return words
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('')
}

/** "cafe-la-esquina" -> "Cafe La Esquina" (título legible a partir del identificador). */
export const slugTitle = (slug: string): string =>
  slug
    .split('-')
    .filter(Boolean)
    .map((w) => w[0]!.toUpperCase() + w.slice(1))
    .join(' ')

/** Cuántos de los valores ya tienen algo escrito. */
export const countFilled = (values: readonly (string | boolean)[]): number =>
  values.filter((v) => (typeof v === 'string' ? v.trim().length > 0 : v)).length

/** Estado de la tarjeta: el del envío manda; si no, "listo" cuando no falta ningún dato. */
export function passStatus(submit: SubmitStatus, filled: number, total: number): PassStatus {
  if (submit !== 'idle') return submit
  return filled >= total ? 'ready' : 'idle'
}

/** Partes del panel en miniatura: 1 dirección y marca, 2 saludo, 3 cifras y gráfico. */
export const PANEL_STAGES = 3

/** Cuántas partes del panel están encendidas: según los datos escritos; al entrar, todas. */
export function litStages(view: Pick<PassView, 'filled' | 'total' | 'status'>): number {
  if (view.status === 'ok') return PANEL_STAGES
  if (view.total <= 0) return 0
  return Math.min(PANEL_STAGES, Math.floor((view.filled * PANEL_STAGES) / view.total))
}

/** Nombre para el saludo del panel: "ana@cafe.cr" -> "ana"; sin dato, vacío. */
export function greetName(person: string, placeholder: string): string {
  if (person === placeholder) return ''
  return person.split('@')[0]!.trim()
}
