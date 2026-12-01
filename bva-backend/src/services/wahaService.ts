import { Op, UniqueConstraintError } from 'sequelize'
import { createWahaClient, runWahaAutomation, type WahaAgentAccess, type WahaAutomationStore, type WahaInbox, type WahaIncomingMessage } from 'bva-agents'
import type { WahaConfig } from '../config/waha.js'
import { Agent, AgentLicense, Tenant } from '../models/index.js'
import { TenantModule } from '../models/platform.js'
import { WahaMessage } from '../models/waha.js'
import { logger } from '../utils/logger.js'
import { createAgentDataPort } from './agentDataPort.js'
import { getLlmClient } from './agentService.js'

/** Respuestas con IA por empresa y por minuto: un chat insistente no dispara el gasto. */
export const WAHA_RUNS_PER_MINUTE = 20
/** Los mensajes traen datos personales: no se guardan para siempre. */
export const WAHA_MESSAGE_DAYS = 90
/** Agente cuya licencia habilita las respuestas por WhatsApp. */
const AGENT_CODE = 'atencion'

export type WahaSender = { sendText(message: { session: string; chatId: string; text: string }): Promise<unknown> }

/** Empresa activa dueña de la sesión, según la configuración del servidor. */
async function tenantOfSession(config: WahaConfig, session: string): Promise<Tenant | null> {
  const slug = config.sessions.get(session)
  return slug ? Tenant.findActiveBySlug(slug) : null
}

/** Bandeja persistida. `onStored` recibe cada mensaje nuevo (no los repetidos). */
export function createWahaInbox(config: WahaConfig, onStored: (message: WahaIncomingMessage) => void): WahaInbox {
  return {
    async tenantForSession(session) {
      const tenant = await tenantOfSession(config, session)
      return tenant ? String(tenant.id) : null
    },
    async insertOnce(message) {
      // Un identificador que no cabe se descarta: truncarlo podría confundir dos mensajes.
      if (message.messageId.length > 191 || message.chatId.length > 80) {
        logger.warn('mensaje de WhatsApp descartado por identificador demasiado largo', { tenantId: message.tenantId })
        return 'duplicate'
      }
      try {
        await WahaMessage.create({ ...message })
      } catch (error) {
        if (error instanceof UniqueConstraintError) return 'duplicate'
        throw error
      }
      onStored(message)
      return 'stored'
    },
  }
}

/** Permiso vigente: sesión de la empresa, módulo de agentes y licencia del agente de atención. */
async function authorize(config: WahaConfig, tenantId: string, session: string): Promise<WahaAgentAccess | null> {
  const tenant = await tenantOfSession(config, session)
  if (!tenant || String(tenant.id) !== tenantId) return null
  const now = new Date()
  const [modules, license] = await Promise.all([
    TenantModule.enabledKeys(tenant.id),
    AgentLicense.findOne({
      where: { tenantId: tenant.id, ...AgentLicense.activeAt(now) },
      include: [{ model: Agent, attributes: ['code'], where: { code: AGENT_CODE, isActive: true } }],
    }),
  ])
  if (!modules.includes('ai_agents') || !license) return null
  return {
    context: {
      tenantId: String(tenant.id),
      tenantName: tenant.name,
      currency: tenant.currency,
      timezone: tenant.timezone,
      now,
      data: createAgentDataPort(tenant.id, { timezone: tenant.timezone }),
    },
    role: 'atención al cliente',
    allowedTools: ['buscar_catalogo'],
  }
}

const keyOf = ({ tenantId, session, messageId }: WahaIncomingMessage) => ({ tenantId, session, messageId })

export function createWahaStore(config: WahaConfig): WahaAutomationStore {
  return {
    authorize: (tenantId, session) => authorize(config, tenantId, session),
    // Todavía no hay pantalla de reglas fijas: responde el agente.
    listRules: async () => [],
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
 * Responde un mensaje de la bandeja. Sin API de WAHA o sin llave de IA el mensaje queda
 * `pending`; si la empresa pasó el tope por minuto, queda en `review` para una persona.
 */
export async function processWahaMessage(config: WahaConfig, message: WahaIncomingMessage, sender?: WahaSender): Promise<void> {
  const client = sender ?? (config.api ? createWahaClient(config.api) : null)
  const llm = getLlmClient()
  if (!client || !llm) return
  const recent = await WahaMessage.count({
    where: { tenantId: message.tenantId, status: { [Op.ne]: 'pending' }, updatedAt: { [Op.gt]: new Date(Date.now() - 60_000) } },
  })
  if (recent >= WAHA_RUNS_PER_MINUTE) {
    await WahaMessage.update({ status: 'review' }, { where: { ...keyOf(message), status: 'pending' } })
    return
  }
  const outcome = await runWahaAutomation(message, createWahaStore(config), client, llm)
  logger.info('mensaje de WhatsApp atendido', { tenantId: message.tenantId, status: outcome.status })
}

/** Borra los mensajes más viejos que el plazo de conservación. */
export const pruneWahaMessages = (days = WAHA_MESSAGE_DAYS) =>
  WahaMessage.destroy({ where: { createdAt: { [Op.lt]: new Date(Date.now() - days * 86_400_000) } } })
