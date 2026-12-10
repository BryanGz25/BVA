/** Esquemas de la configuración de la plataforma (precios y soporte). */
import type { FieldRule } from '../middlewares/validateRequest.js'
import { MODULE_KEYS, type ModuleKey } from '../config/modules.js'
import { BLANK_PLAN_KEYS, type PricingSettings } from '../services/platformSettings.js'
import { HttpError } from '../utils/httpError.js'
import { email, integer, oneOf } from '../utils/validate.js'
import { DECOR_MODES, type DecorMode } from '../config/decor.js'
import { objectValue } from './common.js'

/** Un precio mensual sin IVA, en colones enteros. */
const price = (value: unknown, label: string) => integer(value, label, 1_000, 5_000_000)

const BLANK_LABELS: Record<(typeof BLANK_PLAN_KEYS)[number], string> = { basica: 'Plan básico', negocio: 'Plan negocio', premium: 'Plan premium' }

/** Un objeto con un precio por cada clave conocida; las claves de más se descartan. */
const priceTable =
  <K extends string>(keys: readonly K[], labelOf: (key: K) => string, message: string): FieldRule<Record<K, number>> =>
  (value) => {
    const table = objectValue(value, message)
    return Object.fromEntries(keys.map((key) => [key, price(table[key], labelOf(key))])) as Record<K, number>
  }

/** PUT /admin/settings/pricing — todos los precios a la vez (el formulario los manda completos). */
export const pricingSchema = {
  blankPlans: priceTable(BLANK_PLAN_KEYS, (key) => BLANK_LABELS[key], 'Planes de la página blanca: faltan los precios'),
  modularBase: ((value) => price(value, 'Base de la página modular')) satisfies FieldRule<number>,
  monthlyCap: ((value) => price(value, 'Tope mensual')) satisfies FieldRule<number>,
  modules: priceTable<ModuleKey>(MODULE_KEYS, (key) => `Módulo ${key}`, 'Módulos: faltan los precios'),
}
export const pricingOptions = {
  check: (values: PricingSettings) => {
    if (values.monthlyCap < values.modularBase) throw new HttpError(400, 'El tope mensual no puede ser menor que la base de la página modular')
  },
}

/** PUT /admin/settings/decor { mode } — decoración de temporada del sitio de BVA. */
export const decorSettingsSchema = {
  mode: ((value) => oneOf(value, DECOR_MODES, 'Decoración')) satisfies FieldRule<DecorMode>,
}

/** PUT /admin/settings/support { firstResponseHours, notifyEmail } */
export const supportSettingsSchema = {
  firstResponseHours: ((value) => integer(value, 'Plazo de respuesta (horas)', 1, 168)) satisfies FieldRule<number>,
  notifyEmail: ((value) => (value === null || value === undefined || value === '' ? null : email(value, 'Correo de avisos'))) satisfies FieldRule<string | null>,
}
