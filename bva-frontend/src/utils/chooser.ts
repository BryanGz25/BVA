/**
 * Ayuda para elegir: a partir de lo que la persona quiere que haga su página y su tipo de negocio,
 * recomienda página blanca o modular, con los módulos y el precio. Funciones puras.
 */
import { BUSINESS_TEMPLATE, NEED_MODULES } from '../config/chooser'
import { chooser, modularPlan } from '../content/es'
import { normalizeActive, suggestedFor } from './modularPlan'
import { blankQuote, modularQuote, type Billed } from './pricing'

/** Plan de página blanca que se recomienda cuando alcanza con mostrar el negocio. */
const BLANK_PLAN = 'negocio'

export type Recommendation =
  | { kind: 'blanca'; plan: string; template: string; reasons: string[]; quote: Billed }
  | { kind: 'modular'; business: string; active: string[]; reasons: string[]; quote: Billed }

/** Módulos que piden las necesidades marcadas, sin repetir y en el orden del catálogo. */
export const modulesForNeeds = (needs: readonly string[]): string[] =>
  normalizeActive(needs.flatMap((id) => NEED_MODULES[id] ?? []))

const reasonsFor = (needs: readonly string[]) =>
  chooser.needs.filter((n) => needs.includes(n.id)).map((n) => n.label.toLowerCase())

/** Recomendación, o null si todavía no marcó ninguna necesidad. */
export function recommend(
  needs: readonly string[],
  business: string | null,
): Recommendation | null {
  if (needs.length === 0) return null
  const reasons = reasonsFor(needs)
  const modules = modulesForNeeds(needs)
  if (modules.length === 0) {
    const template = BUSINESS_TEMPLATE[business ?? 'otro'] ?? BUSINESS_TEMPLATE.otro
    return {
      kind: 'blanca',
      plan: BLANK_PLAN,
      template,
      reasons,
      quote: blankQuote(BLANK_PLAN, 'anual'),
    }
  }
  const known = modularPlan.businesses.some((b) => b.id === business)
    ? (business as string)
    : 'otro'
  return {
    kind: 'modular',
    business: known,
    active: modules,
    reasons,
    quote: modularQuote(modules, 'anual'),
  }
}

/** La opción contraria a la recomendada, para quien prefiera la otra. */
export function alternativeFor(rec: Recommendation, business: string | null): Recommendation {
  if (rec.kind === 'modular') {
    const template = BUSINESS_TEMPLATE[rec.business] ?? BUSINESS_TEMPLATE.otro
    return {
      kind: 'blanca',
      plan: BLANK_PLAN,
      template,
      reasons: rec.reasons,
      quote: blankQuote(BLANK_PLAN, 'anual'),
    }
  }
  const known =
    business && modularPlan.businesses.some((b) => b.id === business) ? business : 'otro'
  const suggested = suggestedFor(known)
  const active = suggested.length ? normalizeActive(suggested) : ['crm', 'appointments']
  return {
    kind: 'modular',
    business: known,
    active,
    reasons: rec.reasons,
    quote: modularQuote(active, 'anual'),
  }
}
