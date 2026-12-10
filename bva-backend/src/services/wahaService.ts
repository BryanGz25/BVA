import { Op, UniqueConstraintError } from 'sequelize'
import { createWahaClient, receiveWahaWebhook, runWahaAutomation, type WahaAgentAccess, type WahaAutomationStore, type WahaInbox, type WahaIncomingMessage } from 'bva-agents'
import type { WahaConfig } from '../config/waha.js'
import { Agent, AgentLicense, AgentRun, Tenant } from '../models/index.js'
import { TenantModule } from '../models/platform.js'
import { WahaChat, WahaMessage, WahaRule, WahaSession, type WahaPurpose } from '../models/waha.js'
import { reserveRun, releaseRun, type RunReservation } from './agentQuota.js'
import { HttpError } from '../utils/httpError.js'
import { logger } from '../utils/logger.js'
import { createAgentDataPort } from './agentDataPort.js'
import { getLlmClient } from './agentService.js'
import { isPlatformTenant } from './platformTenant.js'
import { isBotPaused, isKnownOutgoing, recordOutgoing } from './wahaOutbox.js'

/** Respuestas con IA por empresa y por minuto: un chat insistente no dispara el gasto. */
export const WAHA_RUNS_PER_MINUTE = 20
/**
 * Mensajes por chat que el bot atiende con IA: así una sola persona (o alguien que quiera gastar el
 * cupo de la empresa) no consume las ejecuciones pagadas. Lo que pasa del tope lo atiende una persona.
 */
export const WAHA_CHAT_LIMITS = Object.freeze({ perTenMinutes: 5, perDay: 20 })
/** Un mensaje más viejo que esto no se responde solo (reconexiones, reinicios): lo ve una persona. */
export const WAHA_MAX_AGE_MS = 15 * 60_000

/**
 * Cupo por minuto de cada empresa, en memoria. Revisar y anotar ocurre sin esperas (síncrono), así que
 * una ráfaga de mensajes simultáneos no lo puede pasar. Supone un solo proceso de API, como en el VPS.
 */
const tenantSlots = new Map<string, number[]>()
export function takeTenantSlot(tenantId: string, now = Date.now()): boolean {
  const recent = (tenantSlots.get(tenantId) ?? []).filter((at) => at > now - 60_000)
  const allowed = recent.length < WAHA_RUNS_PER_MINUTE
  if (allowed) recent.push(now)
  tenantSlots.set(tenantId, recent)
  return allowed
}

/**
 * ¿Este chat pasó su tope? Cuenta los mensajes entrantes del chat hasta este (por id, en el orden en
 * que llegaron), así que en una ráfaga pasan los primeros y no depende de qué proceso termine antes.
 */
export async function chatOverLimit(message: WahaIncomingMessage, now = Date.now()): Promise<boolean> {
  const row = await WahaMessage.findOne({ where: keyOf(message), attributes: ['id'] })
  if (!row) return true
  const upToThis = { tenantId: message.tenantId, chatId: message.chatId, direction: 'in' as const, id: { [Op.lte]: row.id } }
  const [lastTenMinutes, lastDay] = await Promise.all([
    WahaMessage.count({ where: { ...upToThis, createdAt: { [Op.gt]: new Date(now - 10 * 60_000) } } }),
    WahaMessage.count({ where: { ...upToThis, createdAt: { [Op.gt]: new Date(now - 86_400_000) } } }),
  ])
  return lastTenMinutes > WAHA_CHAT_LIMITS.perTenMinutes || lastDay > WAHA_CHAT_LIMITS.perDay
}

/** Deja un mensaje pendiente para que lo atienda una persona (sin responderlo ni gastar cupo). */
const leaveForPerson = (message: WahaIncomingMessage) =>
  WahaMessage.update({ status: 'review' }, { where: { ...keyOf(message), status: 'pending' } })
/** Los mensajes traen datos personales: no se guardan para siempre. */
export const WAHA_MESSAGE_DAYS = 90
/** Agente cuya licencia habilita las respuestas por WhatsApp. */
const AGENT_CODE = 'atencion'

export type WahaSender = { sendText(message: { session: string; chatId: string; text: string }): Promise<unknown> }

/** Lo que dice el bot de sí mismo según la función que eligió la empresa. */
export const WAHA_ROLES: Readonly<Record<WahaPurpose, string>> = Object.freeze({
  support: 'atención al cliente',
  sales: 'orientación comercial y cotizaciones con los precios del catálogo',
})

type SessionOwner = { tenant: Tenant; purpose: WahaPurpose }

/**
 * Empresa activa dueña de la sesión: la que conectó ese número desde BVA con el servicio activo.
 * Si no hay, la fijada en el servidor (WAHA_SESSIONS).
 */
export async function ownerOfSession(config: WahaConfig, session: string): Promise<SessionOwner | null> {
  const row = await WahaSession.findOne({ where: { session, enabled: true } })
  if (row) {
    const tenant = await Tenant.findOne({ where: { id: row.tenantId, status: { [Op.in]: ['trial', 'active'] } } })
    return tenant ? { tenant, purpose: row.purpose } : null
  }
  const slug = config.sessions.get(session)
  const tenant = slug ? await Tenant.findActiveBySlug(slug) : null
  return tenant ? { tenant, purpose: 'support' } : null
}

/**
 * Bandeja persistida. Guarda la conversación completa: lo que escribe el cliente, los adjuntos (con
 * un aviso) y lo que sale del número. `onStored` recibe solo los mensajes de texto entrantes nuevos,
 * que son los que el bot responde.
 */
export function createWahaInbox(config: WahaConfig, onStored: (message: WahaIncomingMessage) => void): WahaInbox {
  return {
    async tenantForSession(session) {
      const owner = await ownerOfSession(config, session)
      return owner ? String(owner.tenant.id) : null
    },
    async insertOnce(message) {
      // Un identificador que no cabe se descarta: truncarlo podría confundir dos mensajes.
      if (message.messageId.length > 191 || message.chatId.length > 80) {
        logger.warn('mensaje de WhatsApp descartado por identificador demasiado largo', { tenantId: message.tenantId })
        return 'duplicate'
      }
      const { fromMe = false, media = false, contactName = null, receivedAt = new Date(), ...base } = message
      if (fromMe && (await isKnownOutgoing({ ...base, tenantId: base.tenantId }))) return 'duplicate'
      try {
        await WahaMessage.create({
          ...base,
          direction: fromMe ? 'out' : 'in',
          sender: fromMe ? 'phone' : 'customer',
          contactName,
          // Lo propio ya está resuelto; un adjunto lo atiende una persona.
          status: fromMe ? 'sent' : media ? 'review' : 'pending',
        })
      } catch (error) {
        if (error instanceof UniqueConstraintError) return 'duplicate'
        throw error
      }
      if (!fromMe && !media) onStored({ ...base, receivedAt })
      return 'stored'
    },
  }
}

/**
 * Permiso vigente: sesión de la empresa, módulo de agentes y licencia del agente de atención.
 * La empresa de BVA (plataforma) usa sus agentes sin licencia ni cupo, igual que en el panel.
 */
async function authorize(config: WahaConfig, tenantId: string, session: string): Promise<WahaAgentAccess | null> {
  const owner = await ownerOfSession(config, session)
  if (!owner || String(owner.tenant.id) !== tenantId) return null
  const { tenant } = owner
  const now = new Date()
  if (!isPlatformTenant(tenant)) {
    const [modules, license] = await Promise.all([
      TenantModule.enabledKeys(tenant.id),
      AgentLicense.findOne({
        where: { tenantId: tenant.id, ...AgentLicense.activeAt(now) },
        include: [{ model: Agent, attributes: ['code'], where: { code: AGENT_CODE, isActive: true } }],
      }),
    ])
    if (!modules.includes('ai_agents') || !license) return null
  }
  return {
    context: {
      tenantId: String(tenant.id),
      tenantName: tenant.name,
      currency: tenant.currency,
      timezone: tenant.timezone,
      now,
      data: createAgentDataPort(tenant.id, { timezone: tenant.timezone }),
    },
    role: WAHA_ROLES[owner.purpose],
    allowedTools: ['buscar_catalogo'],
  }
}

const keyOf = ({ tenantId, session, messageId }: WahaIncomingMessage) => ({ tenantId, session, messageId })

/**
 * Recibe un evento de WAHA: comprueba la firma (X-Webhook-Hmac) sobre el cuerpo crudo y guarda
 * los mensajes. 401 si la firma falta o es falsa; 400 si el evento no tiene la forma esperada.
 * Devuelve los mensajes nuevos para responderlos después de contestar a WAHA.
 */
export async function receiveSignedWaha(config: WahaConfig, raw: Buffer, signature: string | null): Promise<WahaIncomingMessage[]> {
  const stored: WahaIncomingMessage[] = []
  const result = await receiveWahaWebhook(raw, signature, config.secret, createWahaInbox(config, (message) => stored.push(message)), { includeOwn: true })
  if (result === 'unauthorized') throw new HttpError(401, 'Firma no válida')
  if (result === 'invalid') throw new HttpError(400, 'Evento no válido')
  return stored
}

export function createWahaStore(config: WahaConfig): WahaAutomationStore {
  let reservation: RunReservation = null
  return {
    authorize: (tenantId, session) => authorize(config, tenantId, session),
    listRules: async (tenantId) => (await WahaRule.findAll({ where: { tenantId }, order: [['id', 'ASC']] })).map((r) => ({ id: String(r.id), contains: r.contains, reply: r.reply })),
    async beginRun(message) {
      // Tope por chat (de la base) y después el de la empresa (en memoria, sin esperas en medio).
      if (await chatOverLimit(message)) {
        logger.info('chat de WhatsApp sobre su tope: lo atiende una persona', { tenantId: message.tenantId })
        return false
      }
      if (!takeTenantSlot(message.tenantId)) return false
      const tenant = await Tenant.findByPk(message.tenantId)
      if (tenant && isPlatformTenant(tenant)) {
        reservation = null
        return true
      }
      const license = await AgentLicense.findOne({ where: { tenantId: message.tenantId, ...AgentLicense.activeAt(new Date()) }, include: [{ model: Agent, where: { code: AGENT_CODE, isActive: true } }] })
      if (!license) return false
      try {
        reservation = await reserveRun(message.tenantId, AGENT_CODE, license.source)
        return true
      } catch (error) {
        if (error instanceof HttpError && error.status === 402) return false
        throw error
      }
    },
    async recordRun(message, result, durationMs) {
      try {
        const agent = await Agent.findOne({ where: { code: AGENT_CODE } })
        await AgentRun.create({ tenantId: message.tenantId, agentId: agent!.id, trigger: 'whatsapp',
          inputSummary: 'Consulta recibida por WhatsApp', result: result?.result ?? 'error',
          steps: result?.steps ?? 0, promptTokens: result?.usage.promptTokens ?? 0,
          completionTokens: result?.usage.completionTokens ?? 0, cacheHitTokens: result?.usage.cacheHitTokens ?? 0, durationMs,
          output: null, error: result?.result === 'error' || !result ? 'No se pudo generar la respuesta de WhatsApp' : null,
        })
      } catch (error) {
        await releaseRun(reservation)
        throw error
      }
      if (!result || result.result === 'error') await releaseRun(reservation)
    },
    async claim(message) {
      // UPDATE condicional: de dos procesos a la vez, solo uno toma el mensaje.
      const [affected] = await WahaMessage.update({ status: 'processing' }, { where: { ...keyOf(message), status: 'pending' } })
      return affected === 1
    },
    async finish(message, outcome) {
      await WahaMessage.update({ status: outcome.status }, { where: keyOf(message) })
    },
  }
}

/**
 * Sin API de WAHA, mensaje viejo o chat sobre su tope: queda para una persona. Las reglas no necesitan IA; sin proveedor o cupo,
 * la consulta que necesita IA queda en review para una persona.
 */
export async function processWahaMessage(config: WahaConfig, message: WahaIncomingMessage, sender?: WahaSender): Promise<void> {
  const client = sender ?? (config.api ? createWahaClient(config.api) : null)
  const llm = getLlmClient()
  // Sin API de WAHA no se puede responder: queda para una persona (así no se dispara días después,
  // cuando se configure el envío).
  if (!client) {
    await leaveForPerson(message)
    return
  }
  // Mensaje viejo (reconexión de WAHA o reinicio): responderlo ahora confundiría al cliente.
  if (Date.now() - (message.receivedAt ?? new Date()).getTime() > WAHA_MAX_AGE_MS) {
    await leaveForPerson(message)
    logger.info('mensaje de WhatsApp viejo: lo atiende una persona', { tenantId: message.tenantId })
    return
  }
  // Una persona tomó la conversación: el mensaje queda para ella y el bot no responde.
  if (await isBotPaused(message.tenantId, message.chatId)) {
    await WahaMessage.update({ status: 'disabled' }, { where: { ...keyOf(message), status: 'pending' } })
    return
  }
  // Cada respuesta (regla o IA) queda en la conversación como mensaje del bot.
  const recorded: WahaSender = {
    async sendText(target) {
      const response = await client.sendText(target)
      await recordOutgoing({ tenantId: message.tenantId, ...target }, 'bot', null, response)
      return response
    },
  }
  const outcome = await runWahaAutomation(message, createWahaStore(config), recorded, llm)
  logger.info('mensaje de WhatsApp atendido', { tenantId: message.tenantId, status: outcome.status })
}

/** Borra los mensajes más viejos que el plazo de conservación. */
export async function pruneWahaMessages(days = WAHA_MESSAGE_DAYS): Promise<number> {
  const before = new Date(Date.now() - days * 86_400_000)
  // Los ajustes de un chat sin actividad también se van: el chat es un número de teléfono.
  await WahaChat.destroy({ where: { updatedAt: { [Op.lt]: before } } })
  return WahaMessage.destroy({ where: { createdAt: { [Op.lt]: before } } })
}

/**
 * Solo al arrancar: ningún trabajador del proceso anterior sigue activo. Un mensaje que quedó
 * «procesando» pudo haberse respondido justo antes del reinicio: no se reenvía (quedaría
 * duplicado), pasa a `uncertain` para que lo revise una persona. Los `pending` nunca se enviaron
 * y se retoman una vez.
 */
export async function recoverWahaMessages(config: WahaConfig, sender?: WahaSender): Promise<void> {
  await WahaMessage.update({ status: 'uncertain' }, { where: { status: 'processing' } })
  const messages = await WahaMessage.findAll({ where: { status: 'pending', direction: 'in' }, order: [['id', 'ASC']] })
  for (const message of messages) {
    await processWahaMessage(config, {
      tenantId: String(message.tenantId), session: message.session, messageId: message.messageId, chatId: message.chatId, text: message.text,
      // Cuándo llegó a BVA: si el servidor estuvo caído más de WAHA_MAX_AGE_MS, ya no se responde solo.
      receivedAt: message.createdAt,
    }, sender)
  }
}
