import { useCallback, useEffect, useMemo, useReducer } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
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
} from '../utils/modularPlan'
import { bestAddOn, modularQuote, type Billing } from '../utils/pricing'
import type { ContactPrefill } from './useBlankPreview'

function readSaved(): string | null {
  try {
    return window.localStorage.getItem(PLAN_STORAGE_KEY)
  } catch {
    return null
  }
}

/**
 * Estado del armado del plan modular: rubro, plantilla, módulos, marca, forma de pago y pasos.
 * Guarda el avance en este navegador y apaga sola la marca de "Recién activado".
 */
export function useModularPlan() {
  const location = useLocation()
  const [state, dispatch] = useReducer(planReducer, location.state, (navState: unknown) =>
    startPlanFromNavigation(restorePlan(readSaved()), navState),
  )
  const navigate = useNavigate()

  useEffect(() => {
    try {
      window.localStorage.setItem(PLAN_STORAGE_KEY, serializePlan(state))
    } catch {
      // Sin almacenamiento el asistente funciona igual; solo no recuerda el plan.
    }
  }, [state])

  useEffect(() => {
    if (!state.lastActivated) return undefined
    const id = window.setTimeout(() => dispatch({ type: 'clearHighlight' }), PLAN_HIGHLIGHT_MS)
    return () => window.clearTimeout(id)
  }, [state.lastActivated])

  const actions = useMemo(
    () => ({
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
    }),
    [],
  )

  const wantThisPlan = useCallback(() => {
    const prefill: ContactPrefill = {
      prefill: {
        message: modularPlan.summary.contactMessage(planSummary(state)),
        business: displayName(state),
        offering: 'modular',
      },
    }
    navigate(PATHS.contact, { state: prefill })
  }, [state, navigate])

  return {
    state,
    stepId: PLAN_STEP_IDS[state.step],
    error: planStepError(state.step, state),
    quote: modularQuote(state.active, state.billing),
    /** El módulo que conviene sumar (descuento de paquete o tope), o null. */
    addOn: bestAddOn(state.active, MODULE_IDS, state.billing),
    actions,
    wantThisPlan,
  }
}

export type ModularPlanApi = ReturnType<typeof useModularPlan>
