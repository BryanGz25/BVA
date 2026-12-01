import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useReducedMotion } from '../context/MotionContext'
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
  type Device,
  type LogoShape,
  type TextField,
} from '../utils/blankPreview'
import type { Billing } from '../utils/pricing'
import type { BlankBlockId, EditableBlockId } from '../config/blocks'
import type { PreviewItem } from '../content/es'

/**
 * Estado que el formulario de contacto lee para venir con el mensaje ya escrito.
 * `offering` indica qué página armó: convierte la solicitud en una contratación.
 */
export type ContactPrefill = {
  prefill: { message: string; business: string; offering: 'white_page' | 'modular' | 'custom' | 'agents' }
}

const STAGE_MS = 900
const STAGE_MS_REDUCED = 250

function readSaved(): string | null {
  try {
    return window.localStorage.getItem(PREVIEW_STORAGE_KEY)
  } catch {
    return null
  }
}

/**
 * Estado del editor guiado de la página blanca: borrador, paso actual, validación,
 * guardado en este navegador y la publicación simulada (tres etapas con animación).
 * `coverUrl` es la foto propia de portada: al subirla se elige sola; al quitarla, vuelve el color.
 */
export function useBlankPreview({ coverUrl }: { coverUrl: string | null }) {
  const location = useLocation()
  const [state, dispatch] = useReducer(previewReducer, location.state, (navState: unknown) =>
    startFromNavigation(restoreState(readSaved()), navState),
  )
  const reduced = useReducedMotion()
  const navigate = useNavigate()
  const timers = useRef<number[]>([])

  const cover = state.draft.cover
  useEffect(() => {
    if (coverUrl) dispatch({ type: 'field', key: 'cover', value: 'propia' })
    else if (cover === 'propia') dispatch({ type: 'field', key: 'cover', value: 'color' })
    // Solo reacciona a que la foto aparezca o se quite.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coverUrl])

  useEffect(() => {
    try {
      window.localStorage.setItem(PREVIEW_STORAGE_KEY, serializeState(state))
    } catch {
      // Sin almacenamiento (modo privado): la vista previa funciona igual, solo no se recuerda.
    }
  }, [state])

  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), [])

  const publish = useCallback(() => {
    timers.current.forEach((id) => window.clearTimeout(id))
    const ms = reduced ? STAGE_MS_REDUCED : STAGE_MS
    const stages = blankPreview.publish.stages
    timers.current = stages.map((_, i) =>
      window.setTimeout(() => dispatch({ type: 'publishStage', stage: i }), i * ms),
    )
    timers.current.push(
      window.setTimeout(() => dispatch({ type: 'published' }), stages.length * ms),
    )
    dispatch({ type: 'publishStage', stage: 0 })
  }, [reduced])

  const actions = useMemo(
    () => ({
      chooseTemplate: (id: string) => dispatch({ type: 'template', id }),
      setField: (key: TextField, value: string) => dispatch({ type: 'field', key, value }),
      setShape: (value: LogoShape) => dispatch({ type: 'shape', value }),
      setPlan: (id: string) => dispatch({ type: 'plan', id }),
      setBilling: (value: Billing) => dispatch({ type: 'billing', value }),
      setItem: (index: number, patch: Partial<PreviewItem>) =>
        dispatch({ type: 'item', index, patch }),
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
    }),
    [],
  )

  const { draft } = state
  const wantThisPage = useCallback(() => {
    const prefill: ContactPrefill = {
      prefill: {
        message: blankPreview.publish.contactMessage(draftSummary(draft)),
        business: draft.name.trim(),
        offering: 'white_page',
      },
    }
    navigate(PATHS.contact, { state: prefill })
  }, [draft, navigate])

  return {
    state,
    stepId: STEP_IDS[state.step],
    error: stepError(state.step, draft),
    actions,
    publish,
    wantThisPage,
  }
}

export type BlankPreviewApi = ReturnType<typeof useBlankPreview>
