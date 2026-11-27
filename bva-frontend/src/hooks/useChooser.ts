import { useCallback, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PATHS } from '../routing/paths'
import { alternativeFor, recommend, type Recommendation } from '../utils/chooser'

/** Estado que reciben los asistentes al abrirse desde la ayuda para elegir. */
export type BlankHandoff = { plan: string; template: string }
export type ModularHandoff = { preset: { business: string; active: string[] } }

/**
 * Ayuda para elegir: necesidades marcadas, tipo de negocio y la recomendación que resulta.
 * `open` lleva al asistente que corresponde con todo ya elegido.
 */
export function useChooser() {
  const [needs, setNeeds] = useState<string[]>([])
  const [business, setBusiness] = useState<string | null>(null)
  const navigate = useNavigate()

  const toggleNeed = useCallback((id: string) => {
    setNeeds((list) => (list.includes(id) ? list.filter((n) => n !== id) : [...list, id]))
  }, [])

  const recommendation = useMemo(() => recommend(needs, business), [needs, business])
  const alternative = useMemo(
    () => (recommendation ? alternativeFor(recommendation, business) : null),
    [recommendation, business],
  )

  const open = useCallback(
    (rec: Recommendation) => {
      if (rec.kind === 'blanca') {
        const state: BlankHandoff = { plan: rec.plan, template: rec.template }
        navigate(PATHS.blankPreview, { state })
      } else {
        const state: ModularHandoff = { preset: { business: rec.business, active: rec.active } }
        navigate(PATHS.modularPlan, { state })
      }
    },
    [navigate],
  )

  return { needs, toggleNeed, business, setBusiness, recommendation, alternative, open }
}
