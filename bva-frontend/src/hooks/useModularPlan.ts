import { useCallback, useEffect, useMemo, useReducer } from 'react'
import { useNavigate } from 'react-router-dom'
import { PATHS } from '../routing/paths'
import { PLAN_HIGHLIGHT_MS, PLAN_STORAGE_KEY } from '../config/modularPlan'
import { modularPlan } from '../content/es'
import {
  PLAN_STEP_IDS,
  monthlyTotal,
  planReducer,
  planStepError,
  planSummary,
  restorePlan,
  serializePlan,
} from '../utils/modularPlan'
import type { ContactPrefill } from './useBlankPreview'

function readSaved(): string | null {
  try {
    return window.localStorage.getItem(PLAN_STORAGE_KEY)
  } catch {
    return null
  }
}

/**
 * Estado del armado del plan modular: rubro, módulos activos, mensualidad y pasos.
 * Guarda el avance en este navegador y apaga sola la marca de "Recién activado".
 */
export function useModularPlan() {
  const [state, dispatch] = useReducer(planReducer, null, () => restorePlan(readSaved()))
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
      toggle: (id: string) => dispatch({ type: 'toggle', id }),
      goTo: (step: number) => dispatch({ type: 'goTo', step }),
      next: () => dispatch({ type: 'next' }),
      back: () => dispatch({ type: 'back' }),
      reset: () => dispatch({ type: 'reset' }),
    }),
    [],
  )

  const wantThisPlan = useCallback(() => {
    const business = modularPlan.businesses.find((b) => b.id === state.business)?.label ?? ''
    const prefill: ContactPrefill = {
      prefill: { message: modularPlan.summary.contactMessage(planSummary(state)), business },
    }
    navigate(PATHS.contact, { state: prefill })
  }, [state, navigate])

  return {
    state,
    stepId: PLAN_STEP_IDS[state.step],
    error: planStepError(state.step, state),
    total: monthlyTotal(state.active),
    actions,
    wantThisPlan,
  }
}

export type ModularPlanApi = ReturnType<typeof useModularPlan>
