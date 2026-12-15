/**
 * Acciones que hace solo un agente, sin una persona (userId null): agendar, mover o cancelar una cita
 * y registrar un prospecto desde WhatsApp. Se guardan solo ids y el modo, nunca texto de la conversación.
 */
import { UniqueConstraintError } from 'sequelize'
import type { RunEffect } from 'bva-agents'
import { AgentRunAction } from '../models/index.js'
import type { AgentActionKind } from '../models/agentWork.js'
import type { Id } from '../models/shared.js'
import { logger } from '../utils/logger.js'

type Row = { action: AgentActionKind; itemKey: string; mode: string }

/** Una acción por efecto real (las que no hicieron nada, como «lo hace una persona», no cuentan). */
export function botActionRows(effects: readonly RunEffect[]): Row[] {
  const rows: Row[] = []
  for (const { tool, result } of effects) {
    const r = (result ?? {}) as { citaId?: unknown; id?: unknown; hecho?: unknown; porAprobar?: unknown; cita?: { citaId?: unknown; porAprobar?: unknown } | null }
    if (tool === 'agendar_cita' && r.citaId) rows.push({ action: 'appointment_booked', itemKey: String(r.citaId), mode: r.porAprobar ? 'por_aprobar' : 'automatico' })
    if (tool === 'reprogramar_cita' && r.hecho && r.cita?.citaId) rows.push({ action: 'appointment_moved', itemKey: String(r.cita.citaId), mode: 'automatico' })
    if (tool === 'cancelar_cita' && r.hecho && r.cita?.citaId) rows.push({ action: 'appointment_cancelled', itemKey: String(r.cita.citaId), mode: 'automatico' })
    if (tool === 'registrar_prospecto' && r.id) rows.push({ action: 'lead_captured', itemKey: String(r.id), mode: 'automatico' })
  }
  return rows
}

export async function recordBotEffects(tenantId: Id, runId: Id, effects: readonly RunEffect[]): Promise<void> {
  for (const row of botActionRows(effects)) {
    try {
      await AgentRunAction.create({ tenantId, runId, userId: null, ...row, itemKey: row.itemKey.slice(0, 40) })
    } catch (error) {
      if (error instanceof UniqueConstraintError) continue
      // La cita ya quedó hecha: perder el registro de la acción no la deshace.
      logger.warn('no se pudo registrar una acción del agente', { tenantId: String(tenantId), action: row.action, error })
    }
  }
}
