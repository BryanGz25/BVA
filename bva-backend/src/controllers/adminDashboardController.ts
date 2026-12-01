import type { Request, Response } from 'express'
import { Op } from 'sequelize'
import { Tenant } from '../models/index.js'
import { AiAgent, Campaign, ClientRequest } from '../models/platform.js'
import { AuditLog, LoginAttempt, SecurityBlock, Session } from '../models/security.js'
import { config } from '../config/env.js'
import { withTenantNames } from './adminAuditController.js'

/** GET /api/admin/dashboard — resumen para la pantalla de inicio del panel. */
export async function dashboard(_req: Request, res: Response): Promise<void> {
  const now = new Date()
  const dayAgo = new Date(now.getTime() - 86_400_000)
  const idleCutoff = new Date(now.getTime() - config.session.idleMs)

  const [tenants, newRequests, openRequests, activeCampaigns, activeAgents, activeBlocks, openSessions, failedLogins24h, logins24h, recent] =
    await Promise.all([
      Tenant.findAll({ attributes: ['status'] }),
      ClientRequest.count({ where: { status: 'new' } }),
      ClientRequest.count({ where: { status: { [Op.in]: ['new', 'in_progress'] } } }),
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

  res.json({
    tenants: { total: tenants.length, byStatus },
    requests: { new: newRequests, open: openRequests },
    campaigns: { active: activeCampaigns },
    aiAgents: { active: activeAgents },
    security: { activeBlocks, openSessions, logins24h, failedLogins24h },
    recentActivity: await withTenantNames(recent),
  })
}
