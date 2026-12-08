import { computed, signal } from '@angular/core'
import { useAction, useResource } from './useResource'
import { fetchCurrentLegal, fetchLegalHistory, publishLegal, type LegalInput, type LegalKey } from '../services/adminLegalService'
import { toLegalInput } from '../utils/legalForm'
import { adminLive } from '../content/es'

const text = adminLive.legal

/**
 * Textos legales: documento elegido, su versión vigente, el historial y el borrador de la nueva.
 * Publicar pide confirmación porque una versión publicada no se edita ni se borra.
 */
export function useAdminLegal() {
  const key = signal<LegalKey>('terminos')
  const history = useResource(fetchLegalHistory)
  const current = useResource(async (abort) => {
    const k = key()
    return { key: k, row: await fetchCurrentLegal(k, abort) }
  })
  // La respuesta anterior sigue en memoria mientras llega la del documento recién elegido.
  const loaded = computed(() => (current.data()?.key === key() ? current.data() : null))
  const draft = signal<LegalInput | null>(null)
  const confirming = signal<LegalInput | null>(null)
  const action = useAction(adminLive.saveError)

  const choose = (next: LegalKey) => {
    key.set(next)
    draft.set(null)
    confirming.set(null)
  }
  // Se parte del texto vigente; la versión se escribe de nuevo cada vez.
  const form = computed<LegalInput>(
    () => draft() ?? { version: '', title: loaded()?.row?.title ?? '', body: loaded()?.row?.body ?? '' },
  )
  const change = (field: keyof LegalInput, value: string) => {
    draft.set({ ...form(), [field]: value })
    confirming.set(null)
  }
  const review = () => {
    const input = toLegalInput(form())
    if (typeof input === 'string') return action.fail(input)
    confirming.set(input)
  }
  const publish = async () => {
    const pending = confirming()
    if (!pending || action.busy()) return
    if (await action.run(() => publishLegal(key(), pending), text.published)) {
      draft.set(null)
      history.reload()
      current.reload()
    }
    confirming.set(null)
  }

  return {
    key, choose, history, current, loaded,
    versions: computed(() => (history.data()?.items ?? []).filter((v) => v.document === key())),
    form, change, review, confirming, cancel: () => confirming.set(null), publish, state: action.state, busy: action.busy,
  }
}
export type AdminLegalState = ReturnType<typeof useAdminLegal>
