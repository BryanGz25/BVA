/**
 * Propuesta del plan de un cliente: lo que paga hoy, cuánto ahorraría pagando anual y cuánto
 * sumaría cada módulo que aún no tiene. Usa las mismas reglas de precio del sitio público
 * (base + módulos − descuento por paquete, con tope mensual).
 */
import { MODULE_PRICES } from '../config/pricing'
import { modulePrice, modularQuote, type Billing, type ModularQuote } from './pricing'

export const toBilling = (cycle: 'monthly' | 'yearly' | null | undefined): Billing =>
  cycle === 'yearly' ? 'anual' : 'mensual'

export type PlanProposal = {
  billing: Billing
  /** Cotización actual con sus módulos y su forma de pago. */
  quote: ModularQuote
  /** Precio de lista de cada módulo activo. */
  lines: { id: string; price: number }[]
  /** Los mismos módulos pagados de forma anual. */
  annual: ModularQuote
  /** Lo que ahorraría en un año al pasar a pago anual (0 si ya paga anual). */
  annualSavings: number
  /** Módulos que no tiene y cuánto subiría su mensualidad con cada uno, del más barato al más caro. */
  suggestions: { id: string; extraPerMonth: number }[]
}

export function planProposal(active: readonly string[], billing: Billing): PlanProposal {
  const quote = modularQuote(active, billing)
  const annual = modularQuote(active, 'anual')
  const missing = Object.keys(MODULE_PRICES).filter((id) => !active.includes(id))
  return {
    billing,
    quote,
    lines: active.map((id) => ({ id, price: modulePrice(id) })),
    annual,
    annualSavings: billing === 'anual' ? 0 : quote.perYear - annual.perYear,
    suggestions: missing
      .map((id) => ({
        id,
        extraPerMonth: modularQuote([...active, id], billing).perMonth - quote.perMonth,
      }))
      .sort((a, b) => a.extraPerMonth - b.extraPerMonth),
  }
}
