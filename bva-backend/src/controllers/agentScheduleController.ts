import type { Request, Response } from 'express'
import { Op } from 'sequelize'
import { AgentSchedule, Tenant } from '../models/index.js'
import { validated } from '../middlewares/validateRequest.js'
import { licensedCodes } from '../services/agentLicenses.js'
import { AUTO_PLANS, dueSlot, nextSlot } from '../services/agentSchedule.js'
import { audited } from '../utils/audit.js'
import { HttpError } from '../utils/httpError.js'
import { dayBounds, entry, tenantActor, todayIn } from '../utils/tenantData.js'
import type { agentScheduleSchema } from '../validators/agentRuns.js'

/*
 * Trabajo automático de los agentes de la empresa: su horario, si está encendido, si puede enviar por
 * WhatsApp solo y qué hizo la última vez. El reloj que los pone a trabajar está en services/agentScheduler.
 */

function view(code: string, schedule: AgentSchedule | null, timezone: string, now: Date) {
  const plan = AUTO_PLANS[code]!
  const enabled = schedule?.enabled ?? true
  return {
    code,
    enabled,
    autoSend: schedule?.autoSend ?? false,
    canAutoSend: plan.then === 'whatsapp',
    slot: plan.slot,
    nextRunAt: enabled ? nextSlot(plan.slot, timezone, now) : null,
    lastAt: schedule?.lastStatus ? schedule.lastSlot ?? null : null,
    lastStatus: schedule?.lastStatus ?? null,
    lastNote: schedule?.lastNote ?? null,
    lastRunId: schedule?.lastRunId ? String(schedule.lastRunId) : null,
  }
}

const timezoneOf = async (tenantId: string) => (await Tenant.findByPk(tenantId, { attributes: ['timezone'] }))?.timezone ?? 'America/Costa_Rica'

/** GET /api/agent-schedules — el trabajo automático de cada agente con licencia. */
export async function listSchedules(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const now = new Date()
  const [licensed, rows, timezone] = await Promise.all([
    licensedCodes(actor.tenantId, now),
    AgentSchedule.findAll({ where: { tenantId: actor.tenantId } }),
    timezoneOf(actor.tenantId),
  ])
  const schedules = [...licensed.keys()]
    .filter((code) => code in AUTO_PLANS)
    .map((code) => view(code, rows.find((row) => row.agentCode === code) ?? null, timezone, now))
  res.json({ schedules })
}

/** PATCH /api/agent-schedules/:code { enabled?, autoSend? } — encender o apagar (owner o admin). */
export async function updateSchedule(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const code = String(req.params.code ?? '')
  const changes = validated<typeof agentScheduleSchema>(res)
  const plan = AUTO_PLANS[code]
  if (!plan || !(await licensedCodes(actor.tenantId)).has(code)) throw new HttpError(404, 'Ese agente no trabaja solo en su empresa')
  if (changes.autoSend && plan.then !== 'whatsapp') throw new HttpError(409, 'Este agente no envía mensajes por WhatsApp')
  const now = new Date()
  const timezone = await timezoneOf(actor.tenantId)
  const schedule = await audited(req, async (transaction) => {
    // Al crearla, el turno de hoy que ya pasó no se recupera: empieza en el siguiente.
    const [row] = await AgentSchedule.findOrCreate({
      where: { tenantId: actor.tenantId, agentCode: code },
      defaults: { tenantId: actor.tenantId, agentCode: code, lastSlot: dueSlot(plan.slot, timezone, now) },
      transaction,
    })
    await row.update(
      { ...(changes.enabled !== undefined ? { enabled: changes.enabled } : {}), ...(changes.autoSend !== undefined ? { autoSend: changes.autoSend } : {}), updatedBy: actor.userId },
      { transaction },
    )
    return { result: row, entry: entry(actor, 'agent_schedule.update', 'agent_schedule', row.id, { agent: code, ...changes }) }
  })
  res.json({ schedule: view(code, schedule, timezone, now) })
}

/** GET /api/agent-activity — lo que hicieron hoy los agentes por su cuenta (tarjeta de Inicio). */
export async function todayActivity(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const timezone = await timezoneOf(actor.tenantId)
  const { start, end } = dayBounds(todayIn(timezone), timezone)
  const rows = await AgentSchedule.findAll({
    where: { tenantId: actor.tenantId, lastStatus: { [Op.ne]: null }, lastSlot: { [Op.gte]: start, [Op.lt]: end } },
    order: [['lastSlot', 'DESC']],
  })
  res.json({
    activity: rows.map((row) => ({ code: row.agentCode, at: row.lastSlot, status: row.lastStatus, note: row.lastNote, runId: row.lastRunId ? String(row.lastRunId) : null })),
  })
}
