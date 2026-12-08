import { computed, signal } from '@angular/core'
import { PATHS } from '../routing/paths'
import { alternativeFor, recommend, type Recommendation } from '../utils/chooser'
import { useNavigate } from './useRouter'

/** Estado que reciben los asistentes al abrirse desde la ayuda para elegir. */
export type BlankHandoff = { plan: string; template: string }
export type ModularHandoff = { preset: { business: string; active: string[] } }

/**
 * Ayuda para elegir: necesidades marcadas, tipo de negocio y la recomendación que resulta.
 * `open` lleva al asistente que corresponde con todo ya elegido.
 */
export function useChooser() {
  const needs = signal<string[]>([])
  const business = signal<string | null>(null)
  const navigate = useNavigate()

  const toggleNeed = (id: string) =>
    needs.update((list) => (list.includes(id) ? list.filter((n) => n !== id) : [...list, id]))

  const recommendation = computed(() => recommend(needs(), business()))
  const alternative = computed(() => {
    const rec = recommendation()
    return rec ? alternativeFor(rec, business()) : null
  })

  const open = (rec: Recommendation) => {
    if (rec.kind === 'blanca') {
      const state: BlankHandoff = { plan: rec.plan, template: rec.template }
      void navigate(PATHS.blankPreview, { state })
    } else {
      const state: ModularHandoff = { preset: { business: rec.business, active: rec.active } }
      void navigate(PATHS.modularPlan, { state })
    }
  }

  return {
    needs: needs.asReadonly(),
    toggleNeed,
    business: business.asReadonly(),
    setBusiness: (id: string | null) => business.set(id),
    recommendation,
    alternative,
    open,
  }
}
