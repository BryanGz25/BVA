/**
 * Configuración de la plataforma que el equipo de BVA cambia desde el panel (precios y soporte).
 * Lo que no se ha guardado usa los valores del código, así una base nueva funciona sin configurar.
 */
import type { Transaction } from 'sequelize'
import { BLANK_PLAN_NET_PRICES, MODULAR_BASE_NET, MODULE_NET_PRICES, MONTHLY_CAP_NET } from '../config/pricing.js'
import type { ModuleKey } from '../config/modules.js'
import type { DecorMode } from '../config/decor.js'
import { PlatformSetting, type SettingKey } from '../models/support.js'
import { SuperAdmin } from '../models/SuperAdmin.js'
import type { Id } from '../models/shared.js'

export const BLANK_PLAN_KEYS = Object.keys(BLANK_PLAN_NET_PRICES) as (keyof typeof BLANK_PLAN_NET_PRICES)[]

/** Precios sin IVA, en colones por mes. El sitio les suma el IVA al publicarlos. */
export type PricingSettings = {
  blankPlans: Record<(typeof BLANK_PLAN_KEYS)[number], number>
  modularBase: number
  monthlyCap: number
  modules: Record<ModuleKey, number>
}

export type SupportSettings = {
  /** Horas para responder un ticket desde que la empresa escribe. Pasado el plazo, se marca atrasado. */
  firstResponseHours: number
  /** Correo del equipo que recibe el aviso de cada ticket nuevo (null: no se avisa). */
  notifyEmail: string | null
}

/** Decoración de temporada del sitio de BVA. */
export type DecorSettings = { mode: DecorMode }

export type Settings = { pricing: PricingSettings; support: SupportSettings; decor: DecorSettings }

export const DEFAULT_SETTINGS: Readonly<Settings> = Object.freeze({
  pricing: {
    blankPlans: { ...BLANK_PLAN_NET_PRICES },
    modularBase: MODULAR_BASE_NET,
    monthlyCap: MONTHLY_CAP_NET,
    modules: { ...MODULE_NET_PRICES },
  },
  support: { firstResponseHours: 24, notifyEmail: null },
  // El sitio de BVA se decora solo según el calendario, salvo que el equipo elija otra cosa.
  decor: { mode: 'auto' },
})

/** Lo guardado encima de los valores por defecto (un módulo nuevo del catálogo toma su precio base). */
function merge<K extends SettingKey>(key: K, stored: Record<string, unknown> | undefined): Settings[K] {
  const base = DEFAULT_SETTINGS[key]
  if (!stored) return structuredClone(base) as Settings[K]
  if (key === 'pricing') {
    const pricing = base as PricingSettings
    const saved = stored as Partial<PricingSettings>
    return {
      ...pricing,
      ...saved,
      blankPlans: { ...pricing.blankPlans, ...saved.blankPlans },
      modules: { ...pricing.modules, ...saved.modules },
    } as Settings[K]
  }
  return { ...base, ...stored } as Settings[K]
}

export async function readSetting<K extends SettingKey>(key: K, transaction?: Transaction): Promise<Settings[K]> {
  const row = await PlatformSetting.findByPk(key, { transaction })
  return merge(key, row?.value)
}

export type SettingView<K extends SettingKey> = {
  value: Settings[K]
  defaults: Settings[K]
  custom: boolean
  updatedAt: Date | null
  updatedBy: string | null
}

/** Todos los ajustes con sus valores por defecto y quién los cambió por última vez. */
export async function settingsView(): Promise<{ [K in SettingKey]: SettingView<K> }> {
  const rows = await PlatformSetting.findAll()
  const editors = await SuperAdmin.findAll({ where: { id: rows.map((row) => row.updatedBy).filter((id): id is Id => id !== null) }, attributes: ['id', 'fullName'] })
  const names = new Map(editors.map((admin) => [String(admin.id), admin.fullName]))
  const view = <K extends SettingKey>(key: K): SettingView<K> => {
    const row = rows.find((item) => item.key === key)
    return {
      value: merge(key, row?.value),
      defaults: structuredClone(DEFAULT_SETTINGS[key]) as Settings[K],
      custom: Boolean(row),
      updatedAt: row?.updatedAt ?? null,
      updatedBy: row?.updatedBy ? (names.get(String(row.updatedBy)) ?? null) : null,
    }
  }
  return { pricing: view('pricing'), support: view('support'), decor: view('decor') }
}

export async function saveSetting<K extends SettingKey>(key: K, value: Settings[K], adminId: Id, transaction: Transaction): Promise<Settings[K]> {
  await PlatformSetting.upsert({ key, value: value as Record<string, unknown>, updatedBy: adminId }, { transaction })
  return merge(key, value as Record<string, unknown>)
}

/** Vuelve a los valores del código. */
export async function clearSetting(key: SettingKey, transaction: Transaction): Promise<void> {
  await PlatformSetting.destroy({ where: { key }, transaction })
}
