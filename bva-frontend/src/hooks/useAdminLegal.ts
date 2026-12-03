import { useCallback, useState } from 'react'
import { useAction, useResource } from './useResource'
import {
  fetchCurrentLegal,
  fetchLegalHistory,
  publishLegal,
  type LegalInput,
  type LegalKey,
} from '../services/adminLegalService'
import { toLegalInput } from '../utils/legalForm'
import { adminLive } from '../content/es'

const text = adminLive.legal

/**
 * Textos legales: documento elegido, su versión vigente, el historial y el borrador de la nueva.
 * Publicar pide confirmación porque una versión publicada no se edita ni se borra.
 */
export function useAdminLegal() {
  const [key, setKey] = useState<LegalKey>('terminos')
  const history = useResource(fetchLegalHistory)
  const fetcher = useCallback(
    async (signal: AbortSignal) => ({ key, row: await fetchCurrentLegal(key, signal) }),
    [key],
  )
  const current = useResource(fetcher)
  // La respuesta anterior sigue en memoria mientras llega la del documento recién elegido.
  const loaded = current.data?.key === key ? current.data : null
  const [draft, setDraft] = useState<LegalInput | null>(null)
  const [confirming, setConfirming] = useState<LegalInput | null>(null)
  const action = useAction(adminLive.saveError)

  const choose = (next: LegalKey) => {
    setKey(next)
    setDraft(null)
    setConfirming(null)
  }
  // Se parte del texto vigente; la versión se escribe de nuevo cada vez.
  const form = draft ?? { version: '', title: loaded?.row?.title ?? '', body: loaded?.row?.body ?? '' }
  const change = (field: keyof LegalInput, value: string) => {
    setDraft({ ...form, [field]: value })
    setConfirming(null)
  }
  const review = () => {
    const input = toLegalInput(form)
    if (typeof input === 'string') return action.fail(input)
    setConfirming(input)
  }
  const publish = async () => {
    if (!confirming || action.busy) return
    if (await action.run(() => publishLegal(key, confirming), text.published)) {
      setDraft(null)
      history.reload()
      current.reload()
    }
    setConfirming(null)
  }

  return {
    key,
    choose,
    history,
    current,
    loaded,
    versions: (history.data?.items ?? []).filter((v) => v.document === key),
    form,
    change,
    review,
    confirming,
    cancel: () => setConfirming(null),
    publish,
    state: action.state,
    busy: action.busy,
  }
}
export type AdminLegalState = ReturnType<typeof useAdminLegal>
