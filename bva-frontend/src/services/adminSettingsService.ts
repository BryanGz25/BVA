import { deleteJson, getJson, putJson } from './httpClient'
import { API_URL } from './apiBase'
import type { NetPricing } from '../config/pricing'

/** Configuración de la plataforma desde el panel de BVA (cookie HttpOnly). */
const withCookie = { credentials: 'include' as const }
const base = `${API_URL}/admin/settings`

export type SupportSettings = { firstResponseHours: number; notifyEmail: string | null }
export type SettingView<T> = { value: T; defaults: T; custom: boolean; updatedAt: string | null; updatedBy: string | null }
export type DecorSettings = { mode: string }
export type PlatformSettings = { pricing: SettingView<NetPricing>; support: SettingView<SupportSettings>; decor?: SettingView<DecorSettings> }
type Reply = { settings: PlatformSettings }

export const fetchSettings = async (signal?: AbortSignal) => (await getJson<Reply>(base, { ...withCookie, signal })).settings
export const savePricing = async (pricing: NetPricing) => ((await putJson(`${base}/pricing`, pricing, withCookie)) as Reply).settings
export const resetPricing = async () => ((await deleteJson(`${base}/pricing`, withCookie)) as Reply).settings
export const saveDecorSettings = async (decor: DecorSettings) => ((await putJson(`${base}/decor`, decor, withCookie)) as Reply).settings
export const saveSupportSettings = async (support: SupportSettings) => ((await putJson(`${base}/support`, support, withCookie)) as Reply).settings
