import { Router } from 'express'
import { login, logout, me, myModules } from '../controllers/authController.js'
import { createUser } from '../controllers/userController.js'
import { getTheme } from '../controllers/tenantController.js'
import { createRequest, getSite, trackRequest } from '../controllers/publicController.js'
import { adminLogin, adminLogout, adminMe } from '../controllers/adminAuthController.js'
import { dashboard } from '../controllers/adminDashboardController.js'
import { createTenant, getTenant, listTenants, moduleCatalog, setTenantModules, updateTenant } from '../controllers/adminTenantController.js'
import { listAuditLogs, listLogins } from '../controllers/adminAuditController.js'
import { createBlock, listBlocks, listSessions, releaseBlock, revokeSession } from '../controllers/adminSecurityController.js'
import { createCampaign, listCampaigns, pauseCampaign, updateCampaign } from '../controllers/adminCampaignController.js'
import { addNote, getRequest, listRequests, updateRequest } from '../controllers/adminRequestController.js'
import { createAgent, getAgent, listAgents, pauseAgent, updateAgent } from '../controllers/adminAgentController.js'
import { overview } from '../controllers/clientPanelController.js'
import { aiAgents, appointments, campaigns, commerce, crm, tourism } from '../controllers/clientModuleController.js'
import { createDeletionRequest, getMyTenant, listMyRequests, listUsers, myDeletionRequests } from '../controllers/tenantPanelController.js'
import { listDeletionRequests, resolveDeletionRequest } from '../controllers/adminGovernanceController.js'
import { verifyToken } from '../middlewares/verifyToken.js'
import { requireModule, requireRole, requireSuperAdmin } from '../middlewares/requireRole.js'
import { blockedIpGuard, noStore } from '../middlewares/httpSecurity.js'
import { createRateLimiters, type RateLimits } from '../middlewares/rateLimiters.js'

/** Todas las rutas de la API. Cada grupo declara qué middleware lo protege. */
export function createRouter(limits: Partial<RateLimits> = {}) {
  const limiters = createRateLimiters(limits)
  const router = Router()

  router.use(limiters.global)
  router.use(blockedIpGuard)

  router.get('/health', (_req, res) => {
    res.json({ status: 'ok' })
  })

  // ── Públicas ──
  router.get('/tenants/:slug/theme', getTheme)
  router.get('/tenants/:slug/site', getSite)
  router.post('/requests', limiters.publicForm, createRequest)
  router.post('/requests/track', noStore, limiters.tracking, trackRequest)

  // ── Ingreso de empresas ──
  router.post('/auth/login', noStore, limiters.login, login)
  router.post('/auth/logout', noStore, verifyToken, logout)

  // ── Super administrador ──
  const admin = Router()
  admin.use(noStore)
  admin.post('/auth/login', limiters.login, adminLogin)
  // De aquí en adelante: sesión válida de super administrador y límite por cuenta.
  admin.use(verifyToken, requireSuperAdmin, limiters.admin)
  admin.post('/auth/logout', adminLogout)
  admin.get('/auth/me', adminMe)
  admin.get('/dashboard', dashboard)
  admin.get('/modules', moduleCatalog)
  admin.get('/tenants', listTenants)
  admin.post('/tenants', createTenant)
  admin.get('/tenants/:id', getTenant)
  admin.patch('/tenants/:id', updateTenant)
  admin.put('/tenants/:id/modules', setTenantModules)
  admin.get('/audit-logs', listAuditLogs)
  admin.get('/logins', listLogins)
  admin.get('/security/blocks', listBlocks)
  admin.post('/security/blocks', createBlock)
  admin.delete('/security/blocks/:id', releaseBlock)
  admin.get('/security/sessions', listSessions)
  admin.delete('/security/sessions/:id', revokeSession)
  admin.get('/campaigns', listCampaigns)
  admin.post('/campaigns', createCampaign)
  admin.patch('/campaigns/:id', updateCampaign)
  admin.delete('/campaigns/:id', pauseCampaign)
  admin.get('/requests', listRequests)
  admin.get('/requests/:id', getRequest)
  admin.patch('/requests/:id', updateRequest)
  admin.post('/requests/:id/notes', addNote)
  admin.get('/ai-agents', listAgents)
  admin.post('/ai-agents', createAgent)
  admin.get('/ai-agents/:id', getAgent)
  admin.patch('/ai-agents/:id', updateAgent)
  admin.delete('/ai-agents/:id', pauseAgent)
  admin.get('/deletion-requests', listDeletionRequests)
  admin.patch('/deletion-requests/:id', resolveDeletionRequest)
  router.use('/admin', admin)

  // ── Empresas (usuarios con sesión) ──
  router.use(noStore, verifyToken)
  router.get('/auth/me', me)
  router.get('/tenant', getMyTenant)
  router.get('/tenant/modules', myModules)
  // Panel del cliente: resumen y un listado por módulo; cada uno exige tener su módulo habilitado.
  router.get('/tenant/overview', overview)
  router.get('/tenant/crm', requireModule('crm'), crm)
  router.get('/tenant/appointments', requireModule('appointments'), appointments)
  router.get('/tenant/tourism', requireModule('tourism'), tourism)
  router.get('/tenant/commerce', requireModule('commerce'), commerce)
  router.get('/tenant/campaigns', requireModule('campaigns'), campaigns)
  router.get('/tenant/ai-agents', requireModule('ai_agents'), aiAgents)
  // Datos personales de los clientes de la empresa: el visor no los ve.
  router.get('/tenant/requests', requireRole('owner', 'admin', 'agent'), listMyRequests)
  router.get('/users', requireRole('owner', 'admin'), listUsers)
  router.post('/users', requireRole('owner', 'admin'), createUser)
  router.get('/account/deletion-requests', myDeletionRequests)
  router.post('/account/deletion-requests', limiters.publicForm, createDeletionRequest)

  return router
}
