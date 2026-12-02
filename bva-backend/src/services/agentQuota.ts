import type { Transaction } from 'sequelize'
import { AgentProduct, AgentQuota } from '../models/agentCommerce.js'
import type { LicenseSource } from '../models/agents.js'
import type { Id } from '../models/shared.js'
import { HttpError } from '../utils/httpError.js'
import { proposalRuns } from './agentCatalog.js'

/** Un mes después, sin pasarse del último día (31 ene → 28/29 feb). */
export function addMonth(date: Date, months = 1): Date {
  const next = new Date(date)
  const day = next.getUTCDate()
  next.setUTCDate(1)
  next.setUTCMonth(next.getUTCMonth() + months)
  const last = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0)).getUTCDate()
  next.setUTCDate(Math.min(day, last))
  return next
}

/** Ejecuciones al mes de un agente: las del catálogo (editable en /admin) o las de la propuesta. */
export async function monthlyRuns(agentCode: string, transaction?: Transaction): Promise<number> {
  const product = await AgentProduct.findOne({ where: { kind: 'agent', code: agentCode }, transaction })
  return product?.includedRuns ?? proposalRuns(agentCode)
}

/**
 * Fija el cupo de un agente para un periodo nuevo: lo usado vuelve a 0 y las ejecuciones extra
 * compradas se conservan (no vencen).
 */
export async function setQuota(
  tenantId: Id,
  agentCode: string,
  { includedRuns, periodStart, periodEnd }: { includedRuns: number; periodStart: Date; periodEnd: Date | null },
  transaction?: Transaction,
): Promise<AgentQuota> {
  const quota = await AgentQuota.findOne({ where: { tenantId, agentCode }, transaction })
  if (quota) return quota.update({ includedRuns, usedRuns: 0, periodStart, periodEnd }, { transaction })
  return AgentQuota.create({ tenantId, agentCode, includedRuns, usedRuns: 0, extraRuns: 0, periodStart, periodEnd }, { transaction })
}

/** Suma ejecuciones extra (compradas o regaladas). */
export async function addExtraRuns(tenantId: Id, agentCode: string, runs: number, transaction: Transaction, now = new Date()): Promise<void> {
  const quota = await AgentQuota.findOne({ where: { tenantId, agentCode }, transaction, lock: transaction.LOCK.UPDATE })
  if (quota) await quota.update({ extraRuns: quota.extraRuns + runs }, { transaction })
  else await AgentQuota.create({ tenantId, agentCode, includedRuns: 0, usedRuns: 0, extraRuns: runs, periodStart: now, periodEnd: null }, { transaction })
}

export type RunReservation = { quotaId: Id; bucket: 'included' | 'extra' } | null

/**
 * Reserva una ejecución antes de llamar a la IA. Primero gasta las del mes y después las extra.
 * Sin saldo responde 402 con code `quota_exhausted` (la web ofrece comprar extra).
 *
 * - Licencia manual o cortesía sin fila de cupo: se crea con las ejecuciones del catálogo.
 * - Periodo vencido con la licencia todavía vigente (renovación o gracia): empieza uno nuevo.
 * - Una prueba no se renueva: al agotarse, se agotó.
 * - Licencia manual de un agente sin cupo definido (0): no se limita.
 */
export async function reserveRun(tenantId: Id, agentCode: string, source: LicenseSource, now = new Date()): Promise<RunReservation> {
  const sequelize = AgentQuota.sequelize!
  return sequelize.transaction(async (transaction) => {
    let quota = await AgentQuota.findOne({ where: { tenantId, agentCode }, transaction, lock: transaction.LOCK.UPDATE })
    if (!quota) {
      const runs = await monthlyRuns(agentCode, transaction)
      if (runs === 0 && source === 'manual') return null
      quota = await AgentQuota.create(
        { tenantId, agentCode, includedRuns: runs, usedRuns: 0, extraRuns: 0, periodStart: now, periodEnd: addMonth(now) },
        { transaction },
      )
    }
    if (quota.periodEnd && quota.periodEnd <= now && source !== 'trial') {
      let start = quota.periodEnd
      while (addMonth(start) <= now) start = addMonth(start)
      await quota.update({ usedRuns: 0, periodStart: start, periodEnd: addMonth(start) }, { transaction })
    }
    if (quota.usedRuns < quota.includedRuns) {
      await quota.update({ usedRuns: quota.usedRuns + 1 }, { transaction })
      return { quotaId: quota.id, bucket: 'included' }
    }
    if (quota.extraRuns > 0) {
      await quota.update({ extraRuns: quota.extraRuns - 1 }, { transaction })
      return { quotaId: quota.id, bucket: 'extra' }
    }
    throw new HttpError(
      402,
      source === 'trial'
        ? 'Se terminaron las ejecuciones de la prueba gratuita. Contrate el agente para seguir usándolo.'
        : 'Se agotaron las ejecuciones de este agente para este mes. Puede comprar ejecuciones extra.',
      { code: 'quota_exhausted' },
    )
  })
}

/** Devuelve una ejecución reservada que no llegó a usarse (fallo interno, no culpa del cliente). */
export async function releaseRun(reservation: RunReservation): Promise<void> {
  if (!reservation) return
  const sequelize = AgentQuota.sequelize!
  await sequelize.transaction(async (transaction) => {
    const quota = await AgentQuota.findByPk(reservation.quotaId, { transaction, lock: transaction.LOCK.UPDATE })
    if (!quota) return
    if (reservation.bucket === 'extra') await quota.update({ extraRuns: quota.extraRuns + 1 }, { transaction })
    else if (quota.usedRuns > 0) await quota.update({ usedRuns: quota.usedRuns - 1 }, { transaction })
  })
}
