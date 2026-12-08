import { DestroyRef, computed, effect, inject, signal, untracked } from '@angular/core'
import { useReducedMotion } from '../context/motion'
import { PATHS } from '../routing/paths'
import { PREVIEW_STORAGE_KEY } from '../config/blankPreview'
import { blankPreview } from '../content/es'
import {
  STEP_IDS,
  draftSummary,
  startFromNavigation,
  previewReducer,
  restoreState,
  serializeState,
  stepError,
  type PreviewAction,
  type Device,
  type LogoShape,
  type TextField,
} from '../utils/blankPreview'
import { readStorage, writeStorage } from '../utils/storage'
import type { Billing } from '../utils/pricing'
import type { BlankBlockId, EditableBlockId } from '../config/blocks'
import type { PreviewItem } from '../content/es'
import { useLocation, useNavigate } from './useRouter'
import { IS_BROWSER } from '../utils/browser'

/**
 * Estado que el formulario de contacto lee para venir con el mensaje ya escrito.
 * `offering` indica qué página armó: convierte la solicitud en una contratación.
 */
export type ContactPrefill = {
  prefill: { message: string; business: string; offering: 'white_page' | 'modular' | 'custom' | 'agents' }
}

const STAGE_MS = 900
const STAGE_MS_REDUCED = 250

/**
 * Estado del editor guiado de la página blanca: borrador, paso actual, validación,
 * guardado en este navegador y la publicación simulada (tres etapas con animación).
 * `coverUrl` es la foto propia de portada: al subirla se elige sola; al quitarla, vuelve el color.
 */
export function useBlankPreview(coverUrl: () => string | null) {
  const location = useLocation()
  const state = signal(startFromNavigation(restoreState(readStorage(PREVIEW_STORAGE_KEY)), location.state()))
  const dispatch = (action: PreviewAction) => state.update((current) => previewReducer(current, action))
  const reduced = useReducedMotion()
  const navigate = useNavigate()
  let timers: number[] = []

  // Solo reacciona a que la foto aparezca o se quite; el reductor decide con el borrador actual.
  const hasCoverPhoto = computed(() => Boolean(coverUrl()))
  effect(() => {
    const present = hasCoverPhoto()
    untracked(() => dispatch({ type: 'coverPhoto', present }))
  })

  // Sin almacenamiento (modo privado) la vista previa funciona igual; solo no se recuerda.
  effect(() => void writeStorage(PREVIEW_STORAGE_KEY, serializeState(state())))

  inject(DestroyRef).onDestroy(() => IS_BROWSER && timers.forEach((id) => window.clearTimeout(id)))

  const publish = () => {
    timers.forEach((id) => window.clearTimeout(id))
    const ms = reduced() ? STAGE_MS_REDUCED : STAGE_MS
    const stages = blankPreview.publish.stages
    timers = stages.map((_, i) => window.setTimeout(() => dispatch({ type: 'publishStage', stage: i }), i * ms))
    timers.push(window.setTimeout(() => dispatch({ type: 'published' }), stages.length * ms))
    dispatch({ type: 'publishStage', stage: 0 })
  }

  const actions = {
    chooseTemplate: (id: string) => dispatch({ type: 'template', id }),
    setField: (key: TextField, value: string) => dispatch({ type: 'field', key, value }),
    setShape: (value: LogoShape) => dispatch({ type: 'shape', value }),
    setPlan: (id: string) => dispatch({ type: 'plan', id }),
    setBilling: (value: Billing) => dispatch({ type: 'billing', value }),
    setItem: (index: number, patch: Partial<PreviewItem>) => dispatch({ type: 'item', index, patch }),
    addItem: () => dispatch({ type: 'addItem' }),
    removeItem: (index: number) => dispatch({ type: 'removeItem', index }),
    toggleBlock: (id: BlankBlockId) => dispatch({ type: 'blockToggle', id }),
    moveBlock: (id: BlankBlockId, dir: -1 | 1) => dispatch({ type: 'blockMove', id, dir }),
    setBlockContent: (id: EditableBlockId, value: unknown) => dispatch({ type: 'blockContent', id, value }),
    resetBlock: (id: EditableBlockId) => dispatch({ type: 'blockReset', id }),
    goTo: (step: number) => dispatch({ type: 'goTo', step }),
    next: () => dispatch({ type: 'next' }),
    back: () => dispatch({ type: 'back' }),
    setDevice: (value: Device) => dispatch({ type: 'device', value }),
    editAgain: () => dispatch({ type: 'editAgain' }),
    reset: () => dispatch({ type: 'reset' }),
  }

  const wantThisPage = () => {
    const draft = state().draft
    const prefill: ContactPrefill = {
      prefill: {
        message: blankPreview.publish.contactMessage(draftSummary(draft)),
        business: draft.name.trim(),
        offering: 'white_page',
      },
    }
    void navigate(PATHS.contact, { state: prefill })
  }

  return {
    state: state.asReadonly(),
    draft: computed(() => state().draft),
    stepId: computed(() => STEP_IDS[state().step]),
    error: computed(() => stepError(state().step, state().draft)),
    actions,
    publish,
    wantThisPage,
  }
}

export type BlankPreviewApi = ReturnType<typeof useBlankPreview>
