import { effect, signal, untracked } from '@angular/core'
import { useAction, useResource } from './useResource'
import { fetchSettings, resetPricing, saveDecorSettings, savePricing, saveSupportSettings, type PlatformSettings } from '../services/adminSettingsService'
import { toDecorMode, type DecorMode } from '../utils/seasons'
import { adminLive } from '../content/es'
import { draftOf, parseDraft, type PricingDraft } from '../utils/pricingDraft'

const text = adminLive.settings
export type PriceGroup = 'blankPlans' | 'modules' | 'modularBase' | 'monthlyCap'

/** Configuración de la plataforma: precios del sitio, ajustes de soporte y decoración. */
export function useAdminSettings() {
  const settings = useResource(fetchSettings)
  const current = signal<PlatformSettings | null>(null)
  const draft = signal<PricingDraft | null>(null)
  const support = signal({ hours: '', email: '' })
  const pricing = useAction(adminLive.saveError)
  const supportState = useAction(adminLive.saveError)
  const decor = signal<DecorMode>('auto')
  const decorState = useAction(adminLive.saveError)
  /** Restablecer precios pide confirmar antes. */
  const confirmingReset = signal(false)

  const load = (value: PlatformSettings) => {
    current.set(value)
    draft.set(draftOf(value.pricing.value))
    support.set({ hours: String(value.support.value.firstResponseHours), email: value.support.value.notifyEmail ?? '' })
    decor.set(toDecorMode(value.decor?.value.mode ?? 'auto'))
  }
  effect(() => {
    const data = settings.data()
    if (data) untracked(() => load(data))
  })

  const setPrice = (group: PriceGroup, key: string, value: string) =>
    draft.update((d) => d && (group === 'blankPlans' || group === 'modules' ? { ...d, [group]: { ...d[group], [key]: value } } : { ...d, [group]: value }))

  const saveWith = async (action: ReturnType<typeof useAction>, work: () => Promise<PlatformSettings>, done: string) => {
    let saved: PlatformSettings | null = null
    if ((await action.run(async () => (saved = await work()), done)) && saved) load(saved)
  }

  const save = () => {
    const d = draft()
    const parsed = d && parseDraft(d)
    if (!parsed) return pricing.fail(text.invalid)
    return saveWith(pricing, () => savePricing(parsed), text.savedPricing)
  }
  const reset = () => {
    if (!confirmingReset()) return confirmingReset.set(true)
    confirmingReset.set(false)
    return saveWith(pricing, resetPricing, text.resetDone)
  }
  const saveSupport = () => {
    const hours = Number(support().hours)
    const email = support().email.trim() || null
    return saveWith(supportState, () => saveSupportSettings({ firstResponseHours: Number.isInteger(hours) ? hours : 0, notifyEmail: email }), text.savedSupport)
  }
  const saveDecor = () => saveWith(decorState, () => saveDecorSettings({ mode: decor() }), text.savedDecor)

  return {
    settings, current, draft, setPrice, save, reset, confirmingReset, pricing, support, saveSupport, supportState, decor, saveDecor, decorState,
  }
}
