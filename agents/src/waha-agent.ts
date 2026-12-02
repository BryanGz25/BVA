import type { WahaIncomingMessage } from './waha.js'
import { atencion } from './catalog/atencion.js'
import { runAgent, sanitizeInline, type RunOutcome } from './core/runner.js'
import type { LlmClient } from './core/llm.js'
import type { AgentContext } from './core/types.js'

export interface WahaAutomationRule {
  id: string
  contains: string
  reply: string
}

export type WahaAutomationOutcome =
  | { status: 'disabled' | 'review' | 'failed' }
  | { status: 'sent' | 'uncertain'; ruleId?: string }

export interface WahaAgentAccess {
  context: AgentContext
  /** Customer-facing function, set by an authorized BVA administrator. */
  role: string
  /** Only customer-facing read tools may be enabled on WhatsApp. */
  allowedTools: readonly string[]
}

export interface WahaAutomationStore {
  /** Check current WAHA entitlement and session ownership in BVA. */
  authorize(tenantId: string, session: string): Promise<WahaAgentAccess | null>
  /** Return enabled rules for this tenant and session in priority order. */
  listRules(tenantId: string, session: string): Promise<readonly WahaAutomationRule[]>
  /** Claim a persisted inbox message atomically by tenant, session and message ID. */
  claim(message: WahaIncomingMessage): Promise<boolean>
  beginRun?(message: WahaIncomingMessage): Promise<boolean>
  recordRun?(message: WahaIncomingMessage, result: RunOutcome | null, durationMs: number): Promise<void>
  finish(message: WahaIncomingMessage, outcome: WahaAutomationOutcome): Promise<void>
}

/** Execute one automation for a message loaded from the BVA inbox. */
export async function runWahaAutomation(
  message: WahaIncomingMessage,
  store: WahaAutomationStore,
  sender: { sendText(message: { session: string; chatId: string; text: string }): Promise<unknown> },
  llm: LlmClient | null,
): Promise<WahaAutomationOutcome | { status: 'already-claimed' }> {
  const access = await store.authorize(message.tenantId, message.session)
  if (!access || access.context.tenantId !== message.tenantId) {
    if (!(await store.claim(message))) return { status: 'already-claimed' }
    const outcome = { status: 'disabled' } as const
    await store.finish(message, outcome)
    return outcome
  }
  const rules = await store.listRules(message.tenantId, message.session)
  const text = normalize(message.text)
  const rule = rules.find(({ contains, reply }) => {
    const keyword = normalize(contains)
    return keyword.length > 0 && reply.trim().length > 0 && text.includes(keyword)
  })
  if (!(await store.claim(message))) return { status: 'already-claimed' }

  let outcome: WahaAutomationOutcome = { status: 'review' }
  let reply = rule?.reply
  if (!reply) {
    if (!llm || (store.beginRun && !await store.beginRun(message))) {
      await store.finish(message, outcome)
      return outcome
    }
    const started = Date.now()
    let run: RunOutcome | null = null
    try {
      const agent = {
        ...atencion,
        name: 'Agente WAHA',
        instructions: [
          `Función autorizada por la empresa: ${sanitizeInline(access.role, 120, 'atención al cliente')}`,
          'Contesta en nombre de la empresa en un máximo de 1200 caracteres. Usa solo información pública y verificada.',
          'Si la solicitud queda fuera de tu función, faltan datos o requiere acceso privado o una acción, marca escalar y explica el motivo.',
          'Para precios y servicios usa el catálogo si está habilitado. Escala siempre quejas, temas de salud y pagos. Devuelve prospectoId como null.',
        ].join('\n'),
        // Solo el catálogo público. El motor cruza toolsFor con esta lista, así nunca se agregan las de clientes.
        tools: atencion.tools.filter(({ name }) => name === 'buscar_catalogo' && access.allowedTools.includes(name)),
      }
      const input = agent.parseInput({
        mensaje: message.text,
        canal: 'whatsapp',
        contactoVerificado: verifiedSender(message.chatId),
      })
      const result = await runAgent(agent, input, access.context, llm)
      run = result
      const answer = result.output?.respuesta
      if (result.result === 'error') outcome = { status: 'failed' }
      if (result.result === 'ok' && result.output?.escalar === false &&
          typeof answer === 'string' && answer.trim() && answer.length <= 1200) reply = answer
    } catch {
      outcome = { status: 'failed' }
    } finally {
      await store.recordRun?.(message, run, Date.now() - started)
    }
  }
  if (reply) {
    const currentAccess = await store.authorize(message.tenantId, message.session)
    if (!currentAccess || currentAccess.context.tenantId !== message.tenantId ||
        currentAccess.role !== access.role ||
        access.allowedTools.some((name) => !currentAccess.allowedTools.includes(name))) {
      outcome = { status: 'disabled' }
    } else {
      const ruleId = rule ? { ruleId: rule.id } : {}
      try {
        await sender.sendText({ session: message.session, chatId: message.chatId, text: reply })
        outcome = { status: 'sent', ...ruleId }
      } catch {
        outcome = { status: 'uncertain', ...ruleId }
      }
    }
  }
  await store.finish(message, outcome)
  return outcome
}

/**
 * Número del remitente, probado por la firma de WAHA. Solo los chats `@c.us` traen el teléfono;
 * un `@lid` es un identificador opaco y no sirve como contacto.
 */
function verifiedSender(chatId: string): { telefono: string } | null {
  const phone = /^(\d{8,15})@c\.us$/.exec(chatId)?.[1]
  return phone ? { telefono: `+${phone}` } : null
}

function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase()
}
