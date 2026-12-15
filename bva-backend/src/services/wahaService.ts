import { Op, UniqueConstraintError } from 'sequelize'
import { AGENDA_TOOL_NAMES, createWahaClient, receiveWahaWebhook, runWahaAutomation, WAHA_HOLDING_TEXT, type ChatTurn, type WahaAgentAccess, type WahaAutomationStore, type WahaInbox, type WahaIncomingMessage } from 'bva-agents'
import type { WahaConfig } from '../config/waha.js'
import { config as appConfig } from '../config/env.js'
import { Agent, AgentLicense, AgentRun, Tenant } from '../models/index.js'
import { TenantModule } from '../models/platform.js'
import { WahaChat, WahaMessage, WahaRule, WahaSession, type WahaPurpose } from '../models/waha.js'
import { reserveRun, releaseRun, type RunReservation } from './agentQuota.js'
import { HttpError } from '../utils/httpError.js'
import { logger } from '../utils/logger.js'
import { createAgentDataPort } from './agentDataPort.js'
import { agendaReady } from './availability.js'
import { getLlmClient } from './agentService.js'
import { isPlatformTenant } from './platformTenant.js'
import { isBotPaused, isKnownOutgoing, recordOutgoing, setBotPaused } from './wahaOutbox.js'
import { answerAppointmentReply } from './agentFollowUps.js'
import { recordBotEffects } from './agentBotActions.js'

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
/**
 * Agentes cuya licencia habilita las respuestas por WhatsApp, en orden de preferencia: Atención usa
 * todas las herramientas; Preguntas frecuentes (rag) responde solo con el catálogo.
 */
const BOT_AGENTS = ['atencion', 'rag'] as const
type BotAgent = (typeof BOT_AGENTS)[number]

/** Licencia vigente del bot (la de Atención si tiene las dos). */
async function botLicense(tenantId: string | number, now = new Date()) {
  const licenses = await AgentLicense.findAll({
    where: { tenantId, ...AgentLicense.activeAt(now) },
    include: [{ model: Agent, attributes: ['code'], where: { code: { [Op.in]: [...BOT_AGENTS] }, isActive: true } }],
  })
  const codeOf = (l: AgentLicense) => (l as unknown as { Agent: { code: BotAgent } }).Agent.code
  const license = licenses.find((l) => codeOf(l) === 'atencion') ?? licenses[0]
  return license ? { license, code: codeOf(license) } : null
}
/** Mensajes anteriores del chat que ve la IA, y hasta qué antigüedad (una conversación de hoy). */
export const WAHA_HISTORY_MESSAGES = 10
export const WAHA_HISTORY_MS = 24 * 3_600_000
/** El aviso «una persona le responde en breve» se envía como mucho una vez en este lapso por chat. */
export const WAHA_HOLDING_EVERY_MS = 6 * 3_600_000

/**
 * Herramientas del bot según los módulos de la empresa: el catálogo siempre; registrar prospectos y
 * ver la ficha del cliente con el CRM; sus próximas citas con la agenda. Las de clientes solo
 * responden por el número verificado del chat (lo asegura el agente, no la IA).
 */
export function wahaTools(modules: readonly string[], agent: BotAgent = 'atencion', { agenda = false } = {}): string[] {
  if (agent === 'rag') return ['buscar_catalogo']
  return [
    'buscar_catalogo',
    ...(modules.includes('crm') ? ['buscar_clientes', 'registrar_prospecto'] : []),
    ...(modules.includes('appointments') ? ['citas_de_cliente'] : []),
    // Agenda (huecos, agendar, mover, cancelar): solo con el módulo de citas y el horario configurado.
    ...(agenda ? ['disponibilidad', ...AGENDA_TOOL_NAMES] : []),
  ]
}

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
  const modules = await TenantModule.enabledKeys(tenant.id)
  let agent: BotAgent = 'atencion'
  if (!isPlatformTenant(tenant)) {
    const found = await botLicense(tenant.id, now)
    if (!modules.includes('ai_agents') || !found) return null
    agent = found.code
  }
  const agenda = await agendaReady(tenant.id, modules)
  return {
    context: {
      tenantId: String(tenant.id),
      tenantName: tenant.name,
      currency: tenant.currency,
      timezone: tenant.timezone,
      now,
      data: createAgentDataPort(tenant.id, { timezone: tenant.timezone, platformCatalog: isPlatformTenant(tenant) }),
      capabilities: { agenda },
    },
    role: WAHA_ROLES[owner.purpose],
    allowedTools: wahaTools(modules, agent, { agenda }),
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
  let runCode: BotAgent = 'atencion'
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
      const found = await botLicense(message.tenantId)
      if (!found) return false
      runCode = found.code
      try {
        reservation = await reserveRun(message.tenantId, runCode, found.license.source)
        return true
      } catch (error) {
        if (error instanceof HttpError && error.status === 402) return false
        throw error
      }
    },
    async recordRun(message, result, durationMs) {
      try {
        const agent = await Agent.findOne({ where: { code: runCode } })
        const run = await AgentRun.create({ tenantId: message.tenantId, agentId: agent!.id, trigger: 'whatsapp',
          inputSummary: 'Consulta recibida por WhatsApp', result: result?.result ?? 'error',
          steps: result?.steps ?? 0, promptTokens: result?.usage.promptTokens ?? 0,
          completionTokens: result?.usage.completionTokens ?? 0, cacheHitTokens: result?.usage.cacheHitTokens ?? 0, durationMs,
          provider: result?.llm?.provider ?? null, model: result?.llm?.model ?? null,
          // Sin la salida: trae datos del cliente y la bitácora dura más que los chats (que se borran a
          // los 90 días). Lo que entendió la IA queda en el mensaje del chat (intent, botNote, suggestedReply).
          output: null,
          reviewReason: result?.reviewReason?.slice(0, 300) ?? null,
          reviewKind: result?.result === 'revisar' ? result.reviewKind : null,
          // El motivo real (cuota agotada, llave inválida…), no un mensaje genérico: así se diagnostica.
          error: !result ? 'No se pudo generar la respuesta de WhatsApp' : result.result === 'error' ? result.error ?? 'No se pudo generar la respuesta de WhatsApp' : null,
        })
        // Lo que hizo el agente solo (agendar, mover, cancelar, registrar prospecto): ids, sin texto del chat.
        await recordBotEffects(message.tenantId, run.id, result?.effects ?? [])
      } catch (error) {
        await releaseRun(reservation)
        throw error
      }
      if (!result || result.result === 'error') await releaseRun(reservation)
    },
    async history(message) {
      const current = await WahaMessage.findOne({ where: keyOf(message), attributes: ['id'] })
      if (!current) return []
      const rows = await WahaMessage.findAll({
        where: { tenantId: message.tenantId, chatId: message.chatId, id: { [Op.lt]: current.id }, createdAt: { [Op.gt]: new Date(Date.now() - WAHA_HISTORY_MS) } },
        order: [['id', 'DESC']],
        limit: WAHA_HISTORY_MESSAGES,
        attributes: ['direction', 'text'],
      })
      return rows.reverse().map((m): ChatTurn => ({ de: m.direction === 'in' ? 'cliente' : 'empresa', texto: m.text }))
    },
    async holdingAllowed(message) {
      const recent = await WahaMessage.count({
        where: { tenantId: message.tenantId, chatId: message.chatId, direction: 'out', sender: 'bot', text: WAHA_HOLDING_TEXT, createdAt: { [Op.gt]: new Date(Date.now() - WAHA_HOLDING_EVERY_MS) } },
      })
      return recent === 0
    },
    async handOff(message) {
      await setBotPaused(message.tenantId, message.chatId, true, null)
    },
    async claim(message) {
      // UPDATE condicional: de dos procesos a la vez, solo uno toma el mensaje.
      const [affected] = await WahaMessage.update({ status: 'processing' }, { where: { ...keyOf(message), status: 'pending' } })
      return affected === 1
    },
    async finish(message, outcome) {
      await WahaMessage.update({
        status: outcome.status,
        intent: outcome.intent?.slice(0, 20) ?? null,
        botNote: outcome.note?.slice(0, 300) ?? null,
        suggestedReply: outcome.suggestion ?? null,
      }, { where: keyOf(message) })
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
  // «Sí» o «no» a la confirmación de una cita que envió el agente de citas: la cita cambia sola.
  if (!message.media && !message.fromMe) {
    const reply = await answerAppointmentReply(message.tenantId, message.chatId, message.text)
    if (reply) {
      const response = await client.sendText({ session: message.session, chatId: message.chatId, text: reply.text })
      await recordOutgoing({ tenantId: message.tenantId, session: message.session, chatId: message.chatId, text: reply.text }, 'bot', null, response)
      await WahaMessage.update({ status: 'sent' }, { where: { ...keyOf(message), status: { [Op.in]: ['pending', 'processing'] } } })
      logger.info('cita respondida por WhatsApp', { tenantId: message.tenantId, status: reply.status })
      return
    }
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
  const outcome = await runWahaAutomation(message, createWahaStore(config), recorded, llm, { deadlineMs: appConfig.agents.whatsappDeadlineMs })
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
