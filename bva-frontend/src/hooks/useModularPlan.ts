import { computed, effect, signal } from '@angular/core'
import { PATHS } from '../routing/paths'
import { PLAN_HIGHLIGHT_MS, PLAN_STORAGE_KEY } from '../config/modularPlan'
import { modularPlan } from '../content/es'
import {
  MODULE_IDS,
  PLAN_STEP_IDS,
  displayName,
  planReducer,
  planStepError,
  planSummary,
  restorePlan,
  serializePlan,
  startPlanFromNavigation,
  type PackId,
  type PanelStyle,
  type PlanAction,
} from '../utils/modularPlan'
import { bestAddOn, modularQuote, type Billing } from '../utils/pricing'
import { readStorage, writeStorage } from '../utils/storage'
import type { ContactPrefill } from './useBlankPreview'
import { useLocation, useNavigate } from './useRouter'

/**
 * Estado del armado del plan modular: rubro, plantilla, módulos, marca, forma de pago y pasos.
 * Guarda el avance en este navegador y apaga sola la marca de "Recién activado".
 */
export function useModularPlan() {
  const location = useLocation()
  const state = signal(startPlanFromNavigation(restorePlan(readStorage(PLAN_STORAGE_KEY)), location.state()))
  const dispatch = (action: PlanAction) => state.update((current) => planReducer(current, action))
  const navigate = useNavigate()

  // Sin almacenamiento el asistente funciona igual; solo no recuerda el plan.
  effect(() => void writeStorage(PLAN_STORAGE_KEY, serializePlan(state())))

  effect((onCleanup) => {
    if (!state().lastActivated) return
    const id = window.setTimeout(() => dispatch({ type: 'clearHighlight' }), PLAN_HIGHLIGHT_MS)
    onCleanup(() => window.clearTimeout(id))
  })

  const actions = {
    chooseBusiness: (id: string) => dispatch({ type: 'business', id }),
    choosePack: (id: PackId) => dispatch({ type: 'pack', id }),
    toggle: (id: string) => dispatch({ type: 'toggle', id }),
    setBilling: (value: Billing) => dispatch({ type: 'billing', value }),
    setBrandName: (value: string) => dispatch({ type: 'brandName', value }),
    setColor: (value: string) => dispatch({ type: 'color', value }),
    setPanelStyle: (value: PanelStyle) => dispatch({ type: 'panelStyle', value }),
    goTo: (step: number) => dispatch({ type: 'goTo', step }),
    next: () => dispatch({ type: 'next' }),
    back: () => dispatch({ type: 'back' }),
    reset: () => dispatch({ type: 'reset' }),
  }

  const wantThisPlan = () => {
    const prefill: ContactPrefill = {
      prefill: {
        message: modularPlan.summary.contactMessage(planSummary(state())),
        business: displayName(state()),
        offering: 'modular',
      },
    }
    void navigate(PATHS.contact, { state: prefill })
  }

  return {
    state: state.asReadonly(),
    stepId: computed(() => PLAN_STEP_IDS[state().step]),
    error: computed(() => planStepError(state().step, state())),
    quote: computed(() => modularQuote(state().active, state().billing)),
    /** El módulo que conviene sumar (descuento de paquete o tope), o null. */
    addOn: computed(() => bestAddOn(state().active, MODULE_IDS, state().billing)),
    actions,
    wantThisPlan,
  }
}

export type ModularPlanApi = ReturnType<typeof useModularPlan>
