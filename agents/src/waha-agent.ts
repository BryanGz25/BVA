import type { WahaIncomingMessage } from './waha.js'
import { APPOINTMENT_RULE, atencion, attentionProblems, hasBooking, type ChatTurn } from './catalog/atencion.js'
import { registrarProspecto } from './catalog/tools.js'
import { OUT_OF_TIME_ERROR, runAgent, sanitizeInline, type RunOutcome } from './core/runner.js'
import type { LlmClient } from './core/llm.js'
import type { AgentContext, AgentDefinition, AgentInput, ToolDefinition } from './core/types.js'

export type { ChatTurn } from './catalog/atencion.js'

export interface WahaAutomationRule {
  id: string
  contains: string
  reply: string
}

/** Qué entendió la IA de un mensaje, para mostrarlo en el panel junto al chat. */
export interface WahaAiDetail {
  /** Intención del cliente según la IA (consulta, cita, compra, queja, otro). */
  intent?: string | null
  /** Por qué el mensaje quedó para una persona: el motivo de la IA o la falla. */
  note?: string | null
  /** Respuesta que redactó la IA cuando prefirió que la revise una persona. */
  suggestion?: string | null
}

export type WahaAutomationOutcome =
  | ({ status: 'disabled' | 'review' | 'failed'; holding?: boolean } & WahaAiDetail)
  | ({ status: 'sent' | 'uncertain'; ruleId?: string } & WahaAiDetail)

/**
 * Aviso al cliente cuando su mensaje queda para una persona (la IA escaló o no pudo responder):
 * así nunca queda en silencio sin saber si alguien lo leyó.
 */
/** Nota en la bandeja cuando el cliente pide una cita: el bot respondió y una persona confirma el horario. */
export const WAHA_APPOINTMENT_NOTE = 'Pide una cita: confírmele el horario'
/** La IA apartó el hueco con la cita «por aprobar»: una persona la aprueba o la rechaza. */
export const WAHA_APPROVAL_NOTE = 'Cita por aprobar: apruébela o recházela en Agenda'
/** Una cita «por aprobar» venció sin respuesta: se le avisó al cliente y se le ofreció otro horario. */
export const WAHA_EXPIRED_NOTE = 'Venció una cita por aprobar: ofrézcale otro horario'
/** La IA agendó, movió o canceló sola una cita (no queda por atender). */
export const WAHA_BOOKED_NOTE = 'El bot agendó o cambió una cita'

/**
 * Nota del mensaje según lo que pasó con la agenda. Sin agenda, una petición de cita queda para que
 * una persona confirme el horario (paso 4). Con agenda: por aprobar queda por atender; agendada no.
 */
function appointmentNote(run: RunOutcome, agenda: boolean): string | null {
  return agendaEffectNote(run) ?? (agenda ? null : WAHA_APPOINTMENT_NOTE)
}

/** Nota si la IA agendó, movió o canceló algo en esta ejecución (aunque luego no haya respondido). */
function agendaEffectNote(run: RunOutcome): string | null {
  const effects = run.effects ?? []
  const booked = effects.filter((e) => e.tool === 'agendar_cita').map((e) => e.result as { porAprobar?: boolean })
  const changed = effects.filter((e) => (e.tool === 'reprogramar_cita' || e.tool === 'cancelar_cita') && (e.result as { hecho?: boolean })?.hecho)
  if (booked.some((b) => b?.porAprobar) || changed.some((e) => (e.result as { cita?: { porAprobar?: boolean } }).cita?.porAprobar)) return WAHA_APPROVAL_NOTE
  return booked.length || changed.length ? WAHA_BOOKED_NOTE : null
}

export const WAHA_HOLDING_TEXT = 'Gracias por escribirnos. Una persona de nuestro equipo le responde en breve.'

/**
 * Tope de una respuesta de la IA por WhatsApp: el cliente está esperando en el chat. Al vencer, recibe
 * el aviso de espera y el mensaje queda en la bandeja para una persona (sin pausar el bot).
 */
export const DEFAULT_WAHA_DEADLINE_MS = 45_000

/** Nota en la bandeja cuando la IA no alcanzó a responder dentro del tope. */
export const WAHA_TIMEOUT_NOTE = (deadlineMs: number) => `La IA tardó más de ${Math.round(deadlineMs / 1_000)} s en responder: atiéndalo usted`

export type WahaRunOptions = { deadlineMs?: number }

export interface WahaAgentAccess {
  context: AgentContext
  /** Customer-facing function, set by an authorized BVA administrator. */
  role: string
  /**
   * Herramientas que la empresa tiene habilitadas en WhatsApp (por sus módulos). Las de clientes
   * quedan atadas en código al número verificado del chat; sin número verificado no se dan.
   */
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
  /** Mensajes anteriores del chat (el más viejo primero), para que la IA entienda la conversación. */
  history?(message: WahaIncomingMessage): Promise<readonly ChatTurn[]>
  /** ¿Se puede enviar el aviso de espera? (false si ya se envió hace poco en ese chat). Sin él, no se avisa. */
  holdingAllowed?(message: WahaIncomingMessage): Promise<boolean>
  /** La IA pidió una persona: el bot queda en pausa en ese chat hasta que alguien lo reactive. */
  handOff?(message: WahaIncomingMessage): Promise<void>
  recordRun?(message: WahaIncomingMessage, result: RunOutcome | null, durationMs: number): Promise<void>
  finish(message: WahaIncomingMessage, outcome: WahaAutomationOutcome): Promise<void>
}

type Sender = { sendText(message: { session: string; chatId: string; text: string }): Promise<unknown> }

/** Execute one automation for a message loaded from the BVA inbox. */
export async function runWahaAutomation(
  message: WahaIncomingMessage,
  store: WahaAutomationStore,
  sender: Sender,
  llm: LlmClient | null,
  options: WahaRunOptions = {},
): Promise<WahaAutomationOutcome | { status: 'already-claimed' }> {
  const deadlineMs = options.deadlineMs ?? DEFAULT_WAHA_DEADLINE_MS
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
  let detail: WahaAiDetail = {}
  if (!reply) {
    if (!llm || (store.beginRun && !await store.beginRun(message))) {
      const waiting = { status: 'review', note: llm ? null : 'La IA no está configurada' } as const
      return finishWaiting(message, store, sender, waiting)
    }
    const started = Date.now()
    let run: RunOutcome | null = null
    try {
      const history = (await store.history?.(message)) ?? []
      const agent = whatsappAgent(access)
      const input = agent.parseInput({
        mensaje: message.text,
        canal: 'whatsapp',
        contactoVerificado: verifiedSender(message.chatId),
        historial: history,
      })
      const result = await runAgent(agent, input, access.context, llm, { deadlineMs })
      run = result
      const output = result.output
      const answer = typeof output?.respuesta === 'string' ? output.respuesta.trim() : ''
      detail = { intent: typeof output?.intencion === 'string' ? output.intencion : null }
      if (result.result === 'error') {
        outcome = { status: 'failed' }
        detail = { ...detail, note: result.error === OUT_OF_TIME_ERROR ? WAHA_TIMEOUT_NOTE(deadlineMs) : result.error ?? 'La IA no pudo responder' }
      } else if (output?.escalar === true) {
        // La IA prefiere que lo vea una persona: su borrador queda como sugerencia en el panel.
        detail = { ...detail, note: String(output.motivoEscalamiento ?? '') || 'La IA pidió que lo vea una persona', suggestion: answer || null }
        await store.handOff?.(message)
      } else if (result.result === 'ok' && answer && answer.length <= 1200) {
        reply = answer
        const note = appointmentNote(result, access.allowedTools.includes('agendar_cita'))
        if (output?.intencion === 'cita' || note !== WAHA_APPOINTMENT_NOTE) detail = { ...detail, note }
      } else {
        detail = { ...detail, note: result.reviewReason ?? 'La respuesta de la IA necesita revisión', suggestion: answer || null }
      }
    } catch {
      outcome = { status: 'failed' }
      detail = { ...detail, note: 'La IA no pudo responder' }
    } finally {
      await store.recordRun?.(message, run, Date.now() - started)
    }
    // Sin respuesta pero con una cita ya agendada o cambiada: la persona que lo atienda debe saberlo.
    const done = !reply && run ? agendaEffectNote(run) : null
    if (done) detail = { ...detail, note: [done, detail.note].filter(Boolean).join('. ') }
    if (!reply) return finishWaiting(message, store, sender, { ...(outcome as { status: 'review' | 'failed' }), ...detail })
  }
  const currentAccess = await store.authorize(message.tenantId, message.session)
  if (!currentAccess || currentAccess.context.tenantId !== message.tenantId ||
      currentAccess.role !== access.role ||
      access.allowedTools.some((name) => !currentAccess.allowedTools.includes(name))) {
    outcome = { status: 'disabled' }
  } else {
    const ruleId = rule ? { ruleId: rule.id } : {}
    try {
      await sender.sendText({ session: message.session, chatId: message.chatId, text: reply })
      outcome = { status: 'sent', ...ruleId, ...detail }
    } catch {
      outcome = { status: 'uncertain', ...ruleId, ...detail }
    }
  }
  await store.finish(message, outcome)
  return outcome
}

/**
 * El mensaje queda para una persona. Si el almacén lo permite, se avisa al cliente que lo atienden
 * en breve (una vez por rato, para no repetirlo en cada mensaje). Un fallo al avisar no cambia nada.
 */
async function finishWaiting(
  message: WahaIncomingMessage,
  store: WahaAutomationStore,
  sender: Sender,
  waiting: { status: 'review' | 'failed' } & WahaAiDetail,
): Promise<WahaAutomationOutcome> {
  let holding = false
  if (store.holdingAllowed && (await store.holdingAllowed(message))) {
    try {
      await sender.sendText({ session: message.session, chatId: message.chatId, text: WAHA_HOLDING_TEXT })
      holding = true
    } catch {
      holding = false
    }
  }
  const outcome = { ...waiting, holding }
  await store.finish(message, outcome)
  return outcome
}

/**
 * El agente de atención en WhatsApp: la función que eligió la empresa, solo las herramientas que
 * tiene habilitadas y, al registrar un prospecto, el número verificado del chat (no el que escriba la IA).
 */
function whatsappAgent(access: WahaAgentAccess): AgentDefinition {
  const allowed = (tool: ToolDefinition) => access.allowedTools.includes(tool.name)
  return {
    ...atencion,
    name: 'Agente WAHA',
    instructions: [
      `Función autorizada por la empresa: ${sanitizeInline(access.role, 120, 'atención al cliente')}`,
      'Contesta en nombre de la empresa en un máximo de 1200 caracteres, en tono de WhatsApp: cálido, breve y sin listas largas.',
      'Si la entrada trae historial, es la conversación previa con este cliente: úsala para entender a qué se refiere y no vuelvas a saludar.',
      'Para precios y servicios usa buscar_catalogo. Si tienes buscar_clientes y citas_de_cliente, solo devuelven los datos de quien escribe (su número está verificado).',
      'Si buscar_catalogo indica catalogoVacio = true, no des precios ni servicios: di que una persona le confirma. Si indica coincidencias = false, lo que pidió no está en el catálogo.',
      'Si preguntan por algo que no está en el catálogo (planes, paquetes, promociones), no inventes precios ni detalles: registra el interés con registrar_prospecto si la tienes y di que una persona le confirma.',
      APPOINTMENT_RULE,
      'Sin agendar_cita, no cambies ni canceles citas o reservas: ofrece que una persona lo haga.',
      'Si es alguien nuevo con interés de compra y tienes registrar_prospecto, regístralo una sola vez con su nombre y lo que le interesa, y pon en prospectoId el id devuelto; si no, prospectoId es null.',
      'Si la solicitud queda fuera de tu función, faltan datos o requiere una acción, marca escalar y explica el motivo en una frase. Escala siempre quejas, temas de salud y pagos. Una petición de cita sola no se escala.',
      'Aunque escales, deja en respuesta el mensaje que le enviarías al cliente: una persona lo revisará antes de enviarlo.',
    ].join('\n'),
    verify: (output, memory) =>
      attentionProblems(output, memory, { canRegister: access.allowedTools.includes(registrarProspecto.name), agenda: hasBooking(memory) }),
    // El motor cruza toolsFor con esta lista: una herramienta que la empresa no tiene nunca se agrega.
    tools: atencion.tools.filter(allowed),
    toolsFor: (input: AgentInput) => (atencion.toolsFor?.(input) ?? atencion.tools).map((tool) =>
      tool.name === registrarProspecto.name ? leadFromChat(input) : tool,
    ),
  }
}

/** Registrar prospecto desde WhatsApp: origen WhatsApp y, si el chat lo trae, el número verificado. */
function leadFromChat(input: AgentInput): ToolDefinition {
  const verified = (input.contactoVerificado as { telefono: string | null } | null)?.telefono ?? null
  return {
    ...registrarProspecto,
    execute: (args, ctx) => registrarProspecto.execute({ ...args, origen: 'whatsapp', telefono: verified ?? args.telefono ?? null }, ctx),
  }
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
