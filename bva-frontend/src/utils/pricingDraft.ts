import type { NetPricing } from '../config/pricing'

/** Precios como texto mientras se editan (así el campo puede quedar vacío un momento). */
export type PricingDraft = { blankPlans: Record<string, string>; modularBase: string; monthlyCap: string; modules: Record<string, string> }

const toText = (table: Record<string, number>) => Object.fromEntries(Object.entries(table).map(([key, value]) => [key, String(value)]))
export const draftOf = (p: NetPricing): PricingDraft => ({
  blankPlans: toText(p.blankPlans),
  modularBase: String(p.modularBase),
  monthlyCap: String(p.monthlyCap),
  modules: toText(p.modules),
})

const amount = (value: string) => (/^\d{1,7}$/.test(value.trim()) ? Number(value.trim()) : null)

/** El borrador como precios, o null si algún monto no es un entero. */
export function parseDraft(d: PricingDraft): NetPricing | null {
  const table = (t: Record<string, string>) => {
    const entries = Object.entries(t).map(([key, value]) => [key, amount(value)] as const)
    return entries.every(([, value]) => value !== null) ? (Object.fromEntries(entries) as Record<string, number>) : null
  }
  const blankPlans = table(d.blankPlans)
  const modules = table(d.modules)
  const modularBase = amount(d.modularBase)
  const monthlyCap = amount(d.monthlyCap)
  if (!blankPlans || !modules || modularBase === null || monthlyCap === null) return null
  return { blankPlans, modules, modularBase, monthlyCap }
}
