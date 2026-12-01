import { useCallback, useEffect, useMemo, useReducer } from 'react'
import { useNavigate } from 'react-router-dom'
import { PATHS } from '../routing/paths'
import { customIdea } from '../content/es'
import {
  IDEA_STEP_IDS,
  ideaReducer,
  ideaStepError,
  ideaSummary,
  restoreIdea,
  serializeIdea,
  suggestPath,
  type IdeaMulti,
  type IdeaSingle,
} from '../utils/customIdea'
import type { ContactPrefill } from './useBlankPreview'

const STORAGE_KEY = 'bva:idea-a-medida:v1'

function readSaved(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

/**
 * Estado del asistente «Construyamos su idea»: respuestas, paso, validación, sugerencia del camino
 * más simple y envío al formulario de contacto con la idea ya escrita. Se guarda en este navegador.
 */
export function useCustomIdea() {
  const [state, dispatch] = useReducer(ideaReducer, null, () => restoreIdea(readSaved()))
  const navigate = useNavigate()

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, serializeIdea(state))
    } catch {
      // Sin almacenamiento: funciona igual, solo no recuerda la idea.
    }
  }, [state])

  const actions = useMemo(
    () => ({
      toggle: (field: IdeaMulti, id: string) => dispatch({ type: 'toggle', field, id }),
      pick: (field: IdeaSingle, id: string) => dispatch({ type: 'pick', field, id }),
      setText: (field: 'problem' | 'business', value: string) => dispatch({ type: 'text', field, value }),
      goTo: (step: number) => dispatch({ type: 'goTo', step }),
      next: () => dispatch({ type: 'next' }),
      back: () => dispatch({ type: 'back' }),
      reset: () => dispatch({ type: 'reset' }),
    }),
    [],
  )

  const send = useCallback(() => {
    const prefill: ContactPrefill = {
      prefill: {
        message: customIdea.summary.contactMessage(ideaSummary(state)),
        business: state.business.trim(),
        offering: 'custom',
      },
    }
    navigate(PATHS.contact, { state: prefill })
  }, [state, navigate])

  return {
    state,
    stepId: IDEA_STEP_IDS[state.step],
    error: ideaStepError(state.step, state),
    suggestion: suggestPath(state),
    actions,
    send,
  }
}

export type CustomIdeaApi = ReturnType<typeof useCustomIdea>
