import { Op } from 'sequelize'
import { findAgent } from 'bva-agents'
import { Agent, AgentLicense, AgentSchedule, Tenant, User, type AgentRun } from '../models/index.js'
import type { ScheduleStatus } from '../models/agentWork.js'
import { systemContext } from '../utils/audit.js'
import { HttpError } from '../utils/httpError.js'
import { logger } from '../utils/logger.js'
import { todayIn, type TenantActor } from '../utils/tenantData.js'
import { isPlatformTenant } from './agentAccess.js'
import { autoSendWhatsapp, draftsOf, performAction } from './agentActions.js'
import { executeAgent } from './agentExecution.js'
import { licensedCodes } from './agentLicenses.js'
import { enabledModules, missingFor } from './agentModules.js'
import { releaseRun, reserveRun } from './agentQuota.js'
import { AUTO_PLANS, CATCH_UP_MS, dueSlot, type AutoPlan } from './agentSchedule.js'
import { getLlmClient } from './agentService.js'
import { slowMovers } from './agentInsights.js'

/**
 * El reloj de los agentes: cada minuto busca los turnos que llegaron y pone a trabajar a cada agente
 * con licencia en su empresa. Cada turno se reclama en la base antes de ejecutar (así no corre dos
 * veces aunque haya dos procesos) y se atienden pocos por vuelta para no saturar la IA.
 */
const PER_TICK = 4
let busy = false

type Json = Record<string, unknown>
const list = (value: unknown): Json[] => (Array.isArray(value) ? (value as Json[]) : [])

/** Turnos pendientes: (empresa, agente, momento) con licencia vigente y empresa activa. */
async function pendingTurns(now: Date) {
  const codes = Object.keys(AUTO_PLANS)
  const licenses = await AgentLicense.findAll({
    where: AgentLicense.activeAt(now),
    attributes: ['tenantId'],
    include: [{ model: Agent, attributes: ['code'], where: { isActive: true, code: { [Op.in]: codes } } }],
  })
  const tenantIds = [...new Set(licenses.map((l) => String(l.tenantId)))]
  if (!tenantIds.length) return []
  const [tenants, schedules] = await Promise.all([
    Tenant.findAll({ where: { id: { [Op.in]: tenantIds }, status: { [Op.in]: ['trial', 'active'] } } }),
    AgentSchedule.findAll({ where: { tenantId: { [Op.in]: tenantIds } } }),
  ])
  const turns: { tenant: Tenant; code: string; slot: Date; schedule: AgentSchedule | null }[] = []
  for (const license of licenses) {
    const code = (license as unknown as { Agent: { code: string } }).Agent.code
    const tenant = tenants.find((t) => String(t.id) === String(license.tenantId))
    if (!tenant || turns.some((t) => t.tenant === tenant && t.code === code)) continue
    const slot = dueSlot(AUTO_PLANS[code]!.slot, tenant.timezone, now)
    if (!slot) continue
    const schedule = schedules.find((s) => String(s.tenantId) === String(tenant.id) && s.agentCode === code) ?? null
    if (schedule && (!schedule.enabled || (schedule.lastSlot && schedule.lastSlot >= slot))) continue
    turns.push({ tenant, code, slot, schedule })
  }
  return turns
}

/**
 * Reclama el turno: solo uno lo consigue. La primera vez que una empresa tiene el agente, el turno
 * que ya pasó no se recupera (empieza en el siguiente): así encender BVA no dispara todo de golpe.
 */
async function claim(tenant: Tenant, code: string, slot: Date, schedule: AgentSchedule | null, now: Date): Promise<AgentSchedule | null> {
  if (!schedule) {
    const [row, created] = await AgentSchedule.findOrCreate({ where: { tenantId: tenant.id, agentCode: code }, defaults: { tenantId: tenant.id, agentCode: code, lastSlot: slot } })
    if (created) return null
    schedule = row
    if (!schedule.enabled) return null
  }
  const [count] = await AgentSchedule.update(
    { lastSlot: slot },
    { where: { id: schedule.id, enabled: true, [Op.or]: [{ lastSlot: null }, { lastSlot: { [Op.lt]: slot } }] } },
  )
  if (count !== 1) return null
  if (now.getTime() - slot.getTime() > CATCH_UP_MS) {
    await schedule.update({ lastSlot: slot, lastStatus: 'skipped', lastNote: 'El servidor no estaba disponible a esa hora; trabaja en el próximo turno.' })
    return null
  }
  return schedule.reload()
}

/** Quien firma lo que crea el agente (borradores, archivos): la persona dueña más antigua de la empresa. */
async function ownerActor(tenantId: string): Promise<TenantActor | null> {
  const owner = await User.findOne({ where: { tenantId, role: 'owner', status: 'active' }, order: [['id', 'ASC']], attributes: ['id'] })
  return owner ? { tenantId, userId: String(owner.id), role: 'owner', canWrite: true, canManage: true, seesPersonal: true } : null
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** Qué hace con un resultado listo. Devuelve lo que se cuenta en la actividad. */
async function followUp(code: string, run: AgentRun, schedule: AgentSchedule, modules: readonly string[]): Promise<string> {
  const plan = AUTO_PLANS[code]!
  const output = (run.output ?? {}) as Json
  const actor = await ownerActor(String(run.tenantId))
  if (!actor || !plan.then) return 'Trabajó; el resultado está listo para revisar.'
  const context = systemContext(`Agente ${code} (horario)`)
  const act = (action: NonNullable<AutoPlan['then']>) => performAction(context, actor, String(run.id), { action }, { draftsInReview: true })

  if (plan.then === 'whatsapp') {
    const items = list(code === 'citas' ? output.mensajes : code === 'cobros' ? output.recordatorios : output.seguimientos).length
    if (!items) return 'Trabajó: hoy no hay mensajes que enviar.'
    if (!schedule.autoSend) return `Dejó ${plural(items, 'mensaje listo', 'mensajes listos')} para enviar por WhatsApp.`
    const sent = await autoSendWhatsapp(context, actor, run, code)
    const left = items - sent
    return `Envió ${plural(sent, 'mensaje', 'mensajes')} por WhatsApp${left ? `; ${plural(left, 'quedó listo', 'quedaron listos')} para enviar a mano` : ''}.`
  }
  if (plan.then === 'restock_file') {
    if (!list(output.reponer).length) return 'Revisó el inventario: no hay nada que reponer.'
    await act('restock_file')
    return `Guardó el pedido de reposición (${plural(list(output.reponer).length, 'producto', 'productos')}) en Archivos.`
  }
  if (plan.then === 'report_file') {
    await act('report_file')
    return 'Guardó el reporte en PDF en Archivos.'
  }
  if (plan.then === 'social_drafts') {
    if (!modules.includes('campaigns')) return 'Preparó las publicaciones; active Campañas y redes para guardarlas como borradores.'
    const drafts = draftsOf(code, output).length
    if (!drafts) return 'Trabajó: no hubo publicaciones que guardar.'
    await act('social_drafts')
    return `Dejó ${plural(drafts, 'borrador', 'borradores')} en Redes sociales.`
  }
  if (plan.then === 'assign_dispatches') {
    if (!list(output.rutas).length) return 'Revisó los despachos de hoy: no hay rutas que asignar.'
    const result = await act('assign_dispatches')
    return `Asignó ${plural(result.count ?? 0, 'despacho', 'despachos')} con su camión y chofer.`
  }
  return 'Trabajó; el resultado está listo.'
}

/** Un turno: revisa que pueda trabajar, ejecuta, hace lo que corresponde y anota el resultado. */
async function work(tenant: Tenant, code: string, schedule: AgentSchedule, now: Date): Promise<void> {
  const note = (lastStatus: ScheduleStatus, lastNote: string, lastRunId?: string | null) =>
    schedule.update({ lastStatus, lastNote: lastNote.slice(0, 300), ...(lastRunId !== undefined ? { lastRunId } : {}) })
  const agent = findAgent(code)
  const catalogEntry = await Agent.findOne({ where: { code, isActive: true } })
  const source = (await licensedCodes(String(tenant.id))).get(code)
  if (!agent || !catalogEntry || !source) return void (await note('skipped', 'La empresa ya no tiene la licencia de este agente.'))
  const modules = await enabledModules(String(tenant.id))
  const missing = missingFor(code, modules)
  if (missing.data.length) return void (await note('skipped', 'Le falta el módulo con los datos que usa este agente.'))

  const platform = isPlatformTenant(tenant)
  let reservation
  try {
    reservation = platform ? null : await reserveRun(tenant.id, code, source)
  } catch (error) {
    if (error instanceof HttpError) return void (await note('skipped', 'Se terminaron las ejecuciones del mes de este agente.'))
    throw error
  }
  let run: AgentRun
  try {
    run = await executeAgent({ tenant, agent, catalogEntry, body: await planInput(code, tenant, now), platform, userId: null, tokenId: null, trigger: 'schedule' })
  } catch (error) {
    await releaseRun(reservation)
    throw error
  }
  if (run.result === 'error') {
    await releaseRun(reservation)
    return void (await note('error', 'No pudo terminar; lo intenta en el próximo turno.', String(run.id)))
  }
  // Lo que queda en revisión espera a una persona, salvo los borradores de redes (no se publican solos).
  if (run.result === 'revisar' && AUTO_PLANS[code]!.then !== 'social_drafts') {
    return void (await note('revisar', 'Trabajó; el resultado quedó para que una persona lo revise y apruebe.', String(run.id)))
  }
  try {
    await note('ok', await followUp(code, run, schedule, modules), String(run.id))
  } catch (error) {
    const detail = error instanceof HttpError ? error.message : 'no se pudo completar la acción'
    await note('ok', `Trabajó, pero no pudo terminar el paso final: ${detail}.`, String(run.id))
  }
}

/** Una vuelta del reloj. Devuelve cuántos turnos atendió (para las pruebas). */
/** La entrada del turno. Redes y Multimedia promocionan lo que menos se vende (si la empresa tiene catálogo). */
async function planInput(code: string, tenant: Tenant, now: Date): Promise<Record<string, unknown>> {
  const input = AUTO_PLANS[code]!.input(todayIn(tenant.timezone, now))
  if (code !== 'redes' && code !== 'multimedia') return input
  const names = await slowMovers(String(tenant.id), tenant.timezone, now).catch(() => [])
  if (!names.length) return input
  const focus = `Impulsar lo que menos se ha vendido este mes: ${names.join(', ')}. Mostrar por qué vale la pena y cerrar con un llamado a comprar o reservar.`
  return code === 'redes' ? { ...input, tema: focus } : { ...input, objetivo: focus }
}

export async function runAgentScheduleTick(now = new Date()): Promise<number> {
  if (busy || !getLlmClient()) return 0
  busy = true
  let done = 0
  try {
    for (const turn of await pendingTurns(now)) {
      if (done >= PER_TICK) break
      const schedule = await claim(turn.tenant, turn.code, turn.slot, turn.schedule, now)
      if (!schedule) continue
      done++
      try {
        await work(turn.tenant, turn.code, schedule, now)
      } catch (error) {
        logger.error('fallo en el trabajo automático de un agente', { agent: turn.code, tenantId: String(turn.tenant.id), error })
        await schedule.update({ lastStatus: 'error', lastNote: 'No pudo terminar; lo intenta en el próximo turno.' }).catch(() => undefined)
      }
    }
  } finally {
    busy = false
  }
  return done
}
