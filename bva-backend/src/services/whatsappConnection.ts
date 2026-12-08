import type { Transaction } from 'sequelize'
import { config } from '../config/env.js'
import { WHATSAPP_MONTHLY_NET, WahaSession, type WahaPurpose } from '../models/waha.js'
import type { Id } from '../models/shared.js'
import { HttpError } from '../utils/httpError.js'
import { logger } from '../utils/logger.js'
import { createWahaSessions, type WahaLive, type WahaSessions } from './wahaSessions.js'

let override: WahaSessions | null = null

/** Solo para pruebas: reemplaza WAHA por uno simulado (null para volver al real). */
export function setWahaSessionsForTests(api: WahaSessions | null): void {
  override = api
}

function sessionsApi(): WahaSessions | null {
  if (override) return override
  return config.waha?.api ? createWahaSessions(config.waha.api) : null
}

/** Nombre de la sesión en WAHA: uno por empresa y fijo, así nunca se cruza con otra empresa. */
export const sessionNameFor = (tenantId: Id) => `bva-${tenantId}`

export type ConnectionView = {
  /** BVA activó el servicio para la empresa. */
  enabled: boolean
  purpose: WahaPurpose
  monthlyPrice: string
  /** El servidor tiene WAHA configurado. */
  configured: boolean
  /** `off`: servicio inactivo o WAHA sin configurar. */
  state: WahaLive['state'] | 'off'
  phone: string | null
  name: string | null
}

/** Estado del WhatsApp de una empresa: lo guardado en BVA más el estado en vivo en WAHA. */
export async function connectionView(tenantId: Id): Promise<ConnectionView> {
  const row = await WahaSession.findOne({ where: { tenantId } })
  const api = sessionsApi()
  const base = {
    enabled: row?.enabled ?? false,
    purpose: (row?.purpose ?? 'support') as WahaPurpose,
    monthlyPrice: Number(row?.monthlyPrice ?? WHATSAPP_MONTHLY_NET).toFixed(2),
    configured: Boolean(api),
  }
  if (!row?.enabled || !api) return { ...base, state: 'off', phone: null, name: null }
  return { ...base, ...(await api.status(row.session)) }
}

async function activeSession(tenantId: Id): Promise<{ session: string; api: WahaSessions }> {
  const api = sessionsApi()
  if (!api) throw new HttpError(503, 'WhatsApp todavía no está configurado en el servidor.')
  const row = await WahaSession.findOne({ where: { tenantId } })
  if (!row?.enabled) throw new HttpError(403, 'El servicio de WhatsApp no está activo para su empresa. Solicítelo a BVA.')
  return { session: row.session, api }
}

/** Crea o arranca la sesión del número; después se muestra el QR para vincular el teléfono. */
export async function startConnection(tenantId: Id): Promise<void> {
  const { session, api } = await activeSession(tenantId)
  await api.start(session)
}

/** QR vigente (data URL PNG) o null si el número ya está vinculado o todavía no hay QR. */
export async function connectionQr(tenantId: Id): Promise<string | null> {
  const { session, api } = await activeSession(tenantId)
  return api.qr(session)
}

/** Desvincula el teléfono de la empresa. Puede volver a conectarlo con otro QR. */
export async function disconnect(tenantId: Id): Promise<void> {
  const { session, api } = await activeSession(tenantId)
  await api.remove(session)
}

/** Función del bot (la elige la empresa). Exige el servicio activo. */
export async function setPurpose(tenantId: Id, purpose: WahaPurpose, transaction: Transaction): Promise<WahaPurpose> {
  const row = await WahaSession.findOne({ where: { tenantId }, transaction })
  if (!row?.enabled) throw new HttpError(403, 'El servicio de WhatsApp no está activo para su empresa. Solicítelo a BVA.')
  const before = row.purpose
  await row.update({ purpose }, { transaction })
  return before
}

export type ServiceChanges = { enabled?: boolean; monthlyPrice?: string; purpose?: WahaPurpose }

/** BVA activa o desactiva el servicio de una empresa y fija su mensualidad o la función del bot. */
export async function setWhatsappService(tenantId: Id, changes: ServiceChanges, transaction: Transaction) {
  const [row] = await WahaSession.findOrCreate({
    where: { tenantId },
    defaults: { tenantId, session: sessionNameFor(tenantId) },
    transaction,
  })
  const before = { enabled: row.enabled, monthlyPrice: row.monthlyPrice, purpose: row.purpose }
  await row.update(changes, { transaction })
  return { row, before }
}

/**
 * Al desactivar el servicio el número se desvincula en WAHA. Va aparte de la transacción: si WAHA
 * no responde queda en la bitácora del servidor, y los mensajes de esa sesión ya se ignoran porque
 * el servicio está inactivo.
 */
export async function releaseSession(session: string): Promise<void> {
  const api = sessionsApi()
  if (!api) return
  await api.remove(session).catch((error: unknown) => logger.warn('no se pudo desvincular un número de WhatsApp', { session, error }))
}
