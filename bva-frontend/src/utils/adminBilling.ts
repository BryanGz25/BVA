/**
 * Cuentas del panel de super administrador: mensualidad de cada empresa (con los mismos precios
 * que ve el cliente en el sitio), estado de la suscripción, ingreso mensual y pagos de ejemplo.
 * Funciones puras: `today` se recibe como fecha AAAA-MM-DD para poder probarlas.
 */
import type { DemoTenant, ModuleKey, TenantStatus } from '../config/adminDemo'
import { TRIAL_DAYS } from '../config/pricing'
import { admin, modularPlan, pricing } from '../content/es'
import { blankQuote, formatColones, modularQuote, type Billed, type Billing } from './pricing'
import { draftFromTemplate, type Draft } from './blankPreview'
import { initialPlan, normalizeActive, type PlanState } from './modularPlan'
import { extrasFor, isSiteLayout, type SiteModel } from './siteModel'
import { mergeExtras, normalizeBlocks, sanitizeContent } from './blocks'

export type SubscriptionState = 'Al día' | 'Por vencer' | 'Vencida' | 'En prueba' | 'Suspendida'
export type PaymentStatus = 'Pagado' | 'Pendiente' | 'Rechazado'
export type PaymentMethod = 'SINPE Móvil' | 'Tarjeta' | 'Transferencia'

export type Payment = {
  id: number
  tenantId: number
  date: string
  amount: number
  billing: Billing
  method: PaymentMethod
  status: PaymentStatus
}

/** Días antes del cobro en que la suscripción pasa a "Por vencer". */
const DUE_SOON_DAYS = 7
const METHODS: PaymentMethod[] = ['SINPE Móvil', 'Tarjeta', 'Transferencia']

export const todayIso = (): string => new Date().toISOString().slice(0, 10)

const dayNumber = (iso: string) => Math.round(Date.parse(`${iso}T12:00:00Z`) / 86_400_000)
export const daysBetween = (from: string, to: string) => dayNumber(to) - dayNumber(from)

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

const DATE_FORMAT = new Intl.DateTimeFormat('es-CR', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})
/** "2026-11-27" → "27 nov 2026". */
export const formatDate = (iso: string) =>
  DATE_FORMAT.format(new Date(`${iso}T12:00:00Z`)).replace('.', '')

/** Precio de la empresa con su forma de pago (los mismos precios del sitio público). */
export function tenantQuote(
  t: Pick<DemoTenant, 'kind' | 'plan' | 'modules' | 'billing'>,
): Billed & { monthly: number } {
  return t.kind === 'blanca' ? blankQuote(t.plan, t.billing) : modularQuote(t.modules, t.billing)
}

/** "Página blanca Negocio" o "Modular · 3 módulos". */
export function planLabel(t: Pick<DemoTenant, 'kind' | 'plan' | 'modules'>): string {
  if (t.kind === 'blanca') {
    const plan = pricing.blankPlans.find((p) => p.id === t.plan)?.name ?? t.plan
    return `${pricing.section.blankTitle} ${plan}`
  }
  return `${pricing.section.modularTitle} · ${modularPlan.packMeta.modules(t.modules.length)}`
}

export function subscriptionState(
  t: Pick<DemoTenant, 'status' | 'nextCharge'>,
  today: string,
): SubscriptionState {
  if (t.status === 'Suspendida') return 'Suspendida'
  if (t.status === 'En prueba') return 'En prueba'
  const left = daysBetween(today, t.nextCharge)
  if (left < 0) return 'Vencida'
  return left <= DUE_SOON_DAYS ? 'Por vencer' : 'Al día'
}

/** Ingreso mensual recurrente: lo que pagan por mes las empresas activas (el anual, prorrateado). */
export const monthlyRecurring = (tenants: readonly DemoTenant[]): number =>
  tenants.filter((t) => t.status === 'Activa').reduce((sum, t) => sum + tenantQuote(t).perMonth, 0)

/**
 * Historial de pagos de ejemplo, coherente con cada empresa: mensuales los últimos tres meses o
 * el cobro anual; la suspendida tiene su último cobro rechazado y la vencida, uno pendiente.
 */
export function buildPayments(tenants: readonly DemoTenant[], today: string): Payment[] {
  const list: Payment[] = []
  const push = (t: DemoTenant, date: string, status: PaymentStatus) => {
    const quote = tenantQuote(t)
    list.push({
      id: list.length + 1,
      tenantId: t.id,
      date,
      amount: quote.yearlyCharge ?? quote.monthly,
      billing: t.billing,
      method: METHODS[(t.id + list.length) % METHODS.length],
      status,
    })
  }
  for (const t of tenants) {
    if (t.status === 'En prueba') continue
    if (t.billing === 'anual') {
      push(t, addDays(t.nextCharge, -365), 'Pagado')
      continue
    }
    // Los tres cobros mensuales anteriores, y el del ciclo actual si ya debió cobrarse.
    for (const months of [3, 2, 1]) push(t, addDays(t.nextCharge, -30 * months), 'Pagado')
    const state = subscriptionState(t, today)
    if (state === 'Suspendida') push(t, t.nextCharge, 'Rechazado')
    if (state === 'Vencida') push(t, t.nextCharge, 'Pendiente')
  }
  return list.filter((p) => p.date <= today).sort((a, b) => b.date.localeCompare(a.date))
}

/** Cifras del resumen, calculadas con las empresas y pagos actuales. */
export function adminStats(tenants: readonly DemoTenant[], payments: readonly Payment[]) {
  const pending = payments.filter((p) => p.status === 'Pendiente')
  return [
    {
      label: admin.stats.active,
      value: String(tenants.filter((t) => t.status === 'Activa').length),
    },
    { label: admin.stats.mrr, value: formatColones(monthlyRecurring(tenants)) },
    {
      label: admin.stats.trial,
      value: String(tenants.filter((t) => t.status === 'En prueba').length),
    },
    {
      label: admin.stats.pending,
      value: `${pending.length} · ${formatColones(pending.reduce((s, p) => s + p.amount, 0))}`,
    },
  ]
}

export type NewCompanyInput = {
  name: string
  email: string
  business: string
  kind: 'blanca' | 'modular'
  plan: string
  modules: ModuleKey[]
  billing: Billing
}

export type NewCompanyErrors = Partial<Record<'name' | 'email' | 'modules', string>>

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function validateNewCompany(
  input: NewCompanyInput,
  existing: readonly DemoTenant[],
): NewCompanyErrors {
  const e = admin.newCompany.errors
  const errors: NewCompanyErrors = {}
  const name = input.name.trim()
  if (!name) errors.name = e.name
  else if (existing.some((t) => t.name.toLowerCase() === name.toLowerCase()))
    errors.name = e.duplicate
  if (!EMAIL.test(input.email.trim())) errors.email = e.email
  if (input.kind === 'modular' && input.modules.length === 0) errors.modules = e.modules
  return errors
}

const slugOf = (name: string) =>
  name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)

/** Borrador de la página blanca de la empresa, para verla tal como la ven sus clientes. */
export function tenantDraft(t: DemoTenant): Draft {
  const base = draftFromTemplate(t.site.template)
  return {
    ...base,
    name: t.name,
    color: t.site.color,
    headline: t.site.headline ?? base.headline,
    font: t.site.font ?? base.font,
    lead: t.site.lead ?? base.lead,
    ctaLabel: t.site.ctaLabel ?? base.ctaLabel,
    itemsTitle: t.site.itemsTitle ?? base.itemsTitle,
    items: t.site.items ? t.site.items.map((i) => ({ ...i })) : base.items,
    layout: t.site.layout ?? base.layout,
    plan: t.plan || base.plan,
    billing: t.billing,
    blocks: normalizeBlocks(t.site.blocks),
    content: sanitizeContent(t.site.blockContent),
  }
}

/**
 * Página pública de la empresa tal como la ven sus clientes: en página blanca, con las
 * secciones de su plan; en modular, con una sección por cada módulo activo.
 */
export function siteFromTenant(t: DemoTenant): SiteModel {
  const draft = tenantDraft(t)
  return {
    draft,
    kind: t.kind,
    modules: t.modules,
    layout: isSiteLayout(draft.layout) ? draft.layout : 'clasico',
    extras: mergeExtras(extrasFor(t.site.content ?? t.site.template), draft.content),
  }
}

/** Estado del panel modular de la empresa, con su marca y sus módulos. */
export function tenantPlanState(t: DemoTenant): PlanState {
  return {
    ...initialPlan(),
    business: t.business,
    pack: 'medida',
    active: normalizeActive(t.modules),
    brandName: t.name,
    color: t.site.color,
  }
}

/** Empresa nueva en periodo de prueba (TRIAL_DAYS), con la plantilla de su rubro para la vista previa. */
export function createTenant(
  input: NewCompanyInput,
  id: number,
  today: string,
  template: string,
): DemoTenant {
  return {
    id,
    name: input.name.trim(),
    slug: slugOf(input.name) || `empresa-${id}`,
    email: input.email.trim().toLowerCase(),
    business: input.business,
    kind: input.kind,
    plan: input.kind === 'blanca' ? input.plan : '',
    status: 'En prueba' satisfies TenantStatus,
    modules: input.kind === 'modular' ? input.modules : [],
    billing: input.billing,
    since: today,
    nextCharge: addDays(today, TRIAL_DAYS),
    site: { template, color: '#2f5bff' },
  }
}
