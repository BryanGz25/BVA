import { computed, effect, signal } from '@angular/core'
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
  type IdeaAction,
  type IdeaMulti,
  type IdeaSingle,
} from '../utils/customIdea'
import { readStorage, writeStorage } from '../utils/storage'
import type { ContactPrefill } from './useBlankPreview'
import { useNavigate } from './useRouter'

const STORAGE_KEY = 'bva:idea-a-medida:v1'

/**
 * Estado del asistente «Construyamos su idea»: respuestas, paso, validación, sugerencia del camino
 * más simple y envío al formulario de contacto con la idea ya escrita. Se guarda en este navegador.
 */
export function useCustomIdea() {
  const state = signal(restoreIdea(readStorage(STORAGE_KEY)))
  const dispatch = (action: IdeaAction) => state.update((current) => ideaReducer(current, action))
  const navigate = useNavigate()

  // Sin almacenamiento funciona igual; solo no recuerda la idea.
  effect(() => void writeStorage(STORAGE_KEY, serializeIdea(state())))

  const actions = {
    toggle: (field: IdeaMulti, id: string) => dispatch({ type: 'toggle', field, id }),
    pick: (field: IdeaSingle, id: string) => dispatch({ type: 'pick', field, id }),
    setText: (field: 'problem' | 'business', value: string) => dispatch({ type: 'text', field, value }),
    goTo: (step: number) => dispatch({ type: 'goTo', step }),
    next: () => dispatch({ type: 'next' }),
    back: () => dispatch({ type: 'back' }),
    reset: () => dispatch({ type: 'reset' }),
  }

  const send = () => {
    const current = state()
    const prefill: ContactPrefill = {
      prefill: {
        message: customIdea.summary.contactMessage(ideaSummary(current)),
        business: current.business.trim(),
        offering: 'custom',
      },
    }
    void navigate(PATHS.contact, { state: prefill })
  }

  return {
    state: state.asReadonly(),
    stepId: computed(() => IDEA_STEP_IDS[state().step]),
    error: computed(() => ideaStepError(state().step, state())),
    suggestion: computed(() => suggestPath(state())),
    actions,
    send,
  }
}

export type CustomIdeaApi = ReturnType<typeof useCustomIdea>
