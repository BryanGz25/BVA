/**
 * Cálculo de precios: forma de pago (mensual o anual), descuento por paquete, tope mensual
 * y beneficios desbloqueados. Funciones puras: lo que se ve en pantalla sale de aquí.
 */
import {
  ANNUAL_MONTHS_CHARGED,
  BLANK_PLAN_PRICES,
  BUNDLE_DISCOUNTS,
  MODULAR_BASE_PRICE,
  MODULE_PRICES,
  MONTHLY_CAP,
} from '../config/pricing'
import { pricing } from '../content/es'

export type Billing = 'mensual' | 'anual'
export type OfferKind = 'blanca' | 'modular'

export const isBilling = (value: unknown): value is Billing =>
  value === 'mensual' || value === 'anual'

/** 19900 → "₡19 900" (mismo formato que el resto del sitio). */
export const formatColones = (amount: number): string =>
  `₡${Math.round(amount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ')}`

const round100 = (amount: number) => Math.round(amount / 100) * 100

export type Billed = {
  /** Lo que paga por mes (en anual, el equivalente mensual). */
  perMonth: number
  /** Cobro único del año (solo anual). */
  yearlyCharge: number | null
  /** Lo que cuesta un año completo con esta forma de pago. */
  perYear: number
}

/** Aplica la forma de pago a una mensualidad: en anual se cobran 10 meses y se reciben 12. */
export function applyBilling(monthly: number, billing: Billing): Billed {
  if (billing === 'mensual') return { perMonth: monthly, yearlyCharge: null, perYear: monthly * 12 }
  const yearly = monthly * ANNUAL_MONTHS_CHARGED
  return { perMonth: round100(yearly / 12), yearlyCharge: yearly, perYear: yearly }
}

export const modulePrice = (id: string): number => MODULE_PRICES[id] ?? 0

/** Mensualidad más baja con que se puede empezar (pago mensual): el «desde» del sitio. */
export const startingPrice = (kind: OfferKind): number =>
  kind === 'blanca' ? Math.min(...Object.values(BLANK_PLAN_PRICES)) : MODULAR_BASE_PRICE

export const blankPlanPrice = (id: string): number =>
  BLANK_PLAN_PRICES[id] ?? BLANK_PLAN_PRICES.negocio

/** Descuento por paquete según la cantidad de módulos (0 si son menos de 3). */
export const bundleRate = (count: number): number =>
  BUNDLE_DISCOUNTS.find((d) => count >= d.minModules)?.rate ?? 0

export type ModularQuote = Billed & {
  base: number
  /** Suma de los módulos a precio de lista. */
  modulesList: number
  discountRate: number
  discount: number
  /** Lo que se rebaja por el tope mensual (0 si no llega al tope). */
  capSavings: number
  /** Mensualidad final, con descuento y tope. */
  monthly: number
  /** Ahorro en un año frente a pagar todo a precio de lista y mes a mes. */
  yearlySavings: number
}

/** Cotización de la página modular: base + módulos − paquete, con tope, y la forma de pago. */
export function modularQuote(active: readonly string[], billing: Billing): ModularQuote {
  const modulesList = active.reduce((sum, id) => sum + modulePrice(id), 0)
  const discountRate = bundleRate(active.length)
  const discount = round100(modulesList * discountRate)
  const beforeCap = MODULAR_BASE_PRICE + modulesList - discount
  const monthly = Math.min(beforeCap, MONTHLY_CAP)
  const billed = applyBilling(monthly, billing)
  const listYear = (MODULAR_BASE_PRICE + modulesList) * 12
  return {
    ...billed,
    base: MODULAR_BASE_PRICE,
    modulesList,
    discountRate,
    discount,
    capSavings: beforeCap - monthly,
    monthly,
    yearlySavings: listYear - billed.perYear,
  }
}

export type AddOnHint = { id: string; extraPerMonth: number; savedPerMonth: number }

/**
 * El módulo que conviene sumar: entre los que cuestan menos que su precio de lista (porque activan
 * un descuento de paquete o porque el plan llega al tope), el que menos sube la mensualidad; a
 * igual costo, el que más ahorra. null si ninguno trae ventaja.
 */
export function bestAddOn(active: readonly string[], candidates: readonly string[], billing: Billing): AddOnHint | null {
  const current = modularQuote(active, billing).perMonth
  // Solo hay algo que contar si el módulo sube el descuento de nivel o el plan toca el tope;
  // si no, todos los módulos traen el mismo descuento y la sugerencia sería ruido.
  const nextTier = bundleRate(active.length + 1) > bundleRate(active.length)
  let best: AddOnHint | null = null
  for (const id of candidates) {
    if (active.includes(id)) continue
    const next = modularQuote([...active, id], billing)
    if (!nextTier && next.capSavings === 0) continue
    const extraPerMonth = next.perMonth - current
    const savedPerMonth = applyBilling(modulePrice(id), billing).perMonth - extraPerMonth
    if (savedPerMonth <= 0) continue
    if (!best || extraPerMonth < best.extraPerMonth || (extraPerMonth === best.extraPerMonth && savedPerMonth > best.savedPerMonth)) {
      best = { id, extraPerMonth, savedPerMonth }
    }
  }
  return best
}

/** Cotización de un plan de página blanca con la forma de pago. */
export function blankQuote(
  planId: string,
  billing: Billing,
): Billed & { monthly: number; yearlySavings: number } {
  const monthly = blankPlanPrice(planId)
  const billed = applyBilling(monthly, billing)
  return { ...billed, monthly, yearlySavings: monthly * 12 - billed.perYear }
}

export type BenefitView = { id: string; label: string; unlocked: boolean }

/**
 * Beneficios del plan. Los del pago anual se muestran bloqueados en mensual (es el incentivo
 * para cambiar); "sin permanencia" solo aplica al pago mensual.
 */
export function benefitsFor(kind: OfferKind, billing: Billing): BenefitView[] {
  return pricing.benefits
    .filter((b) => !b.only || b.only === kind)
    .filter((b) => !(b.when === 'mensual' && billing === 'anual'))
    .map((b) => ({
      id: b.id,
      label: b.label.replace('{tope}', formatColones(MONTHLY_CAP)),
      unlocked: b.when !== 'anual' || billing === 'anual',
    }))
}
