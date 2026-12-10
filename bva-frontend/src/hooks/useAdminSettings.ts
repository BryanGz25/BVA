import { useCallback, useEffect, useState } from 'react'
import { useAction, useResource } from './useResource'
import type { NetPricing } from '../config/pricing'
import { fetchSettings, resetPricing, saveDecorSettings, savePricing, saveSupportSettings, type PlatformSettings } from '../services/adminSettingsService'
import { toDecorMode, type DecorMode } from '../utils/seasons'
import { adminLive } from '../content/es'

const text = adminLive.settings

/** Precios como texto mientras se editan (así el campo puede quedar vacío un momento). */
export type PricingDraft = { blankPlans: Record<string, string>; modularBase: string; monthlyCap: string; modules: Record<string, string> }

const toText = (table: Record<string, number>) => Object.fromEntries(Object.entries(table).map(([key, value]) => [key, String(value)]))
export const draftOf = (p: NetPricing): PricingDraft => ({
  blankPlans: toText(p.blankPlans),
  modularBase: String(p.modularBase),
  monthlyCap: String(p.monthlyCap),
  modules: toText(p.modules),
})

const amount = (value: string) => (/^\d{1,7}$/.test(value.trim()) ? Number(value.trim()) : null)

/** El borrador como precios, o null si algún monto no es un entero. */
export function parseDraft(d: PricingDraft): NetPricing | null {
  const table = (t: Record<string, string>) => {
    const entries = Object.entries(t).map(([key, value]) => [key, amount(value)] as const)
    return entries.every(([, value]) => value !== null) ? (Object.fromEntries(entries) as Record<string, number>) : null
  }
  const blankPlans = table(d.blankPlans)
  const modules = table(d.modules)
  const modularBase = amount(d.modularBase)
  const monthlyCap = amount(d.monthlyCap)
  if (!blankPlans || !modules || modularBase === null || monthlyCap === null) return null
  return { blankPlans, modules, modularBase, monthlyCap }
}

/** Configuración de la plataforma: precios del sitio y ajustes de soporte. */
export function useAdminSettings() {
  const settings = useResource(fetchSettings)
  const [current, setCurrent] = useState<PlatformSettings | null>(null)
  const [draft, setDraft] = useState<PricingDraft | null>(null)
  const [support, setSupport] = useState({ hours: '', email: '' })
  const pricingAction = useAction(adminLive.saveError)
  const supportAction = useAction(adminLive.saveError)
  const [decor, setDecor] = useState<DecorMode>('auto')
  const decorAction = useAction(adminLive.saveError)

  const load = useCallback((value: PlatformSettings) => {
    setCurrent(value)
    setDraft(draftOf(value.pricing.value))
    setSupport({ hours: String(value.support.value.firstResponseHours), email: value.support.value.notifyEmail ?? '' })
    setDecor(toDecorMode(value.decor?.value.mode ?? 'auto'))
  }, [])
  useEffect(() => {
    if (settings.data) load(settings.data)
  }, [settings.data, load])

  const setPrice = (group: 'blankPlans' | 'modules' | 'modularBase' | 'monthlyCap', key: string, value: string) =>
    setDraft((d) => d && (group === 'blankPlans' || group === 'modules' ? { ...d, [group]: { ...d[group], [key]: value } } : { ...d, [group]: value }))

  const save = async () => {
    const pricing = draft && parseDraft(draft)
    if (!pricing) return pricingAction.fail(text.invalid)
    let saved: PlatformSettings | null = null
    if (await pricingAction.run(async () => { saved = await savePricing(pricing) }, text.savedPricing) && saved) load(saved)
  }
  const reset = async () => {
    if (!window.confirm(text.confirmReset)) return
    let saved: PlatformSettings | null = null
    if (await pricingAction.run(async () => { saved = await resetPricing() }, text.resetDone) && saved) load(saved)
  }
  const saveSupport = async () => {
    const hours = Number(support.hours)
    let saved: PlatformSettings | null = null
    const ok = await supportAction.run(async () => {
      saved = await saveSupportSettings({ firstResponseHours: Number.isInteger(hours) ? hours : 0, notifyEmail: support.email.trim() || null })
    }, text.savedSupport)
    if (ok && saved) load(saved)
  }

  const saveDecor = async () => {
    let saved: PlatformSettings | null = null
    if (await decorAction.run(async () => { saved = await saveDecorSettings({ mode: decor }) }, text.savedDecor) && saved) load(saved)
  }

  return {
    settings, current, draft, setPrice, save, reset, pricing: pricingAction, support, setSupport, saveSupport, supportState: supportAction,
    decor, setDecor, saveDecor, decorState: decorAction,
  }
}
