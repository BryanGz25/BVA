import type { Request, Response } from 'express'
import { Op } from 'sequelize'
import { AgentOrder, AgentSubscription, DeletionRequest, Subscription, SubscriptionPayment, SupportTicket, Tenant } from '../models/index.js'
import { AiAgent, Campaign, ClientRequest } from '../models/platform.js'
import { AuditLog, LoginAttempt, SecurityBlock, Session } from '../models/security.js'
import { config } from '../config/env.js'
import { dueWhere } from '../services/billingService.js'
import { readSetting } from '../services/platformSettings.js'
import { withTenantNames } from '../utils/names.js'
import { todayIn } from '../utils/tenantData.js'
import { bvaRequestsWhere } from './adminRequestController.js'

/** Lo que espera una acción del super administrador, además de solicitudes y bloqueos. */
async function attention() {
  const { firstResponseHours } = await readSetting('support')
  const [pendingPayments, graceSubscriptions, expiredSubscriptions, pendingDeletions, agentOrdersInReview, openTickets, overdueTickets] = await Promise.all([
    SubscriptionPayment.count({ where: { status: 'pending' } }),
    Subscription.count({ where: dueWhere('grace') }),
    Subscription.count({ where: dueWhere('expired') }),
    DeletionRequest.count({ where: { status: 'pending' } }),
    AgentOrder.count({ where: { status: 'review' } }),
    SupportTicket.count({ where: { status: 'open' } }),
    SupportTicket.count({ where: { status: 'open', awaitingSince: { [Op.lte]: new Date(Date.now() - firstResponseHours * 3_600_000) } } }),
  ])
  return { pendingPayments, graceSubscriptions, expiredSubscriptions, pendingDeletions, agentOrdersInReview, openTickets, overdueTickets }
}

/**
 * Agentes de IA vendidos: lo que suman al mes (con IVA, en colones) y cuántos hay por estado.
 * El ingreso de los planes ya sale de /admin/revenue; aquí va solo la parte de los agentes.
 */
async function agentBilling() {
  const rows = await AgentSubscription.findAll({ where: { status: { [Op.in]: ['active', 'grace', 'paused'] } }, attributes: ['status', 'total', 'currency'] })
  const count = (status: string) => rows.filter((r) => r.status === status).length
  const cents = rows.filter((r) => r.status !== 'paused' && r.currency === 'CRC').reduce((sum, r) => sum + Math.round(Number(r.total) * 100), 0)
  return { monthlyRecurring: cents / 100, active: count('active'), grace: count('grace'), paused: count('paused') }
}

/** Empresas con plan, según cómo van con el pago: al día, en sus 5 días de gracia o vencidas. */
async function planStanding(attention: { graceSubscriptions: number; expiredSubscriptions: number }) {
  const upToDate = await Subscription.count({
    where: { status: { [Op.in]: ['active', 'trialing', 'past_due'] }, currentPeriodEnd: { [Op.gte]: todayIn('America/Costa_Rica') } },
  })
  return { upToDate, grace: attention.graceSubscriptions, expired: attention.expiredSubscriptions }
}

/** GET /api/admin/dashboard — resumen para la pantalla de inicio del panel. */
export async function dashboard(_req: Request, res: Response): Promise<void> {
  const now = new Date()
  const dayAgo = new Date(now.getTime() - 86_400_000)
  const idleCutoff = new Date(now.getTime() - config.session.idleMs)

  const ownRequests = await bvaRequestsWhere()
  const [tenants, newRequests, openRequests, activeCampaigns, activeAgents, activeBlocks, openSessions, failedLogins24h, logins24h, recent] =
    await Promise.all([
      // Solo clientes: BVA (la empresa de plataforma) no se cuenta como una empresa más.
      Tenant.findAll({ attributes: ['status'], where: { isPlatform: false } }),
      ClientRequest.count({ where: { ...ownRequests, status: 'new' } }),
      ClientRequest.count({ where: { ...ownRequests, status: { [Op.in]: ['new', 'in_progress'] } } }),
      Campaign.count({ where: { status: 'active', startsAt: { [Op.lte]: now }, endsAt: { [Op.gte]: now } } }),
      AiAgent.count({ where: { status: 'active' } }),
      SecurityBlock.count({ where: { releasedAt: null } }),
      Session.count({ where: { revokedAt: null, lastActivityAt: { [Op.gte]: idleCutoff }, expiresAt: { [Op.gt]: now } } }),
      LoginAttempt.count({ where: { success: false, createdAt: { [Op.gte]: dayAgo } } }),
      LoginAttempt.count({ where: { success: true, createdAt: { [Op.gte]: dayAgo } } }),
      AuditLog.findAll({ order: [['id', 'DESC']], limit: 10 }),
    ])

  const byStatus: Record<string, number> = {}
  for (const tenant of tenants) byStatus[tenant.status] = (byStatus[tenant.status] ?? 0) + 1

  const pending = await attention()
  const [agents, standing] = await Promise.all([agentBilling(), planStanding(pending)])
  res.json({
    attention: pending,
    agentBilling: agents,
    planStanding: standing,
    tenants: { total: tenants.length, byStatus },
    requests: { new: newRequests, open: openRequests },
    campaigns: { active: activeCampaigns },
    aiAgents: { active: activeAgents },
    security: { activeBlocks, openSessions, logins24h, failedLogins24h },
    recentActivity: await withTenantNames(recent),
  })
}
