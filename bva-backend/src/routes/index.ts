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
import { createRateLimiters, type RateLimits, type RateLimitStoreFactory } from '../middlewares/rateLimiters.js'
import { createAgentRouter, agentRunRouter, agentTokenRouter } from './agents.js'
import { ready } from '../controllers/healthController.js'
import { createAccountRouter } from './account.js'
import { adminAgentLicenseRouter, tenantExtrasRouter } from './panelExtras.js'
import { crmRouter } from './crm.js'
import { adminMatrixRouter, createCompanyMatrixRouter, createPlatformRouter } from './matrix.js'
import { getPublicLegal } from '../controllers/legalController.js'
import { validateBody } from '../middlewares/validateBody.js'
import { loginSchema } from '../validators/auth.js'
import { isBot, publicRequestSchema } from '../validators/requests.js'
import { newUserSchema } from '../validators/users.js'

/** Todas las rutas de la API. Cada grupo declara qué middleware lo protege. */
export function createRouter(limits: Partial<RateLimits> = {}, store?: RateLimitStoreFactory) {
  const limiters = createRateLimiters(limits, store)
  const router = Router()

  // Antes de límites y bloqueos: el orquestador consulta la disponibilidad aunque la base falle.
  router.get('/health/ready', noStore, ready)
  router.use(limiters.global)
  router.use(blockedIpGuard)

  router.get('/health', (_req, res) => {
    res.json({ status: 'ok' })
  })

  // ── Públicas ──
  router.get('/tenants/:slug/theme', getTheme)
  router.get('/tenants/:slug/site', getSite)
  router.post('/requests', limiters.publicForm, validateBody(publicRequestSchema, { skip: isBot }), createRequest)
  router.post('/requests/track', noStore, limiters.tracking, trackRequest)
  router.get('/public/legal/:documento', getPublicLegal)

  // ── Cuenta, equipo, registro y consentimientos (públicas y con sesión) ──
  router.use(createAccountRouter(limiters))

  // ── Agentes de IA: aceptan la sesión de un usuario o un token de agente (bva_agt_...) ──
  router.use('/agents', noStore, createAgentRouter(store))

  // ── Ingreso de empresas ──
  router.post('/auth/login', noStore, limiters.login, validateBody(loginSchema), login)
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
  admin.use(adminAgentLicenseRouter)
  admin.use(adminMatrixRouter)
  router.use('/admin', admin)

  // ── Herramientas internas de BVA (super administrador) ──
  router.use('/platform', createPlatformRouter(limiters, store))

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
  router.get('/users', requireRole('owner', 'admin', 'viewer'), listUsers)
  router.post('/users', requireRole('owner', 'admin'), validateBody(newUserSchema), createUser)
  router.get('/account/deletion-requests', myDeletionRequests)
  router.post('/account/deletion-requests', limiters.publicForm, createDeletionRequest)
  router.use('/agent-runs', agentRunRouter)
  router.use('/agent-tokens', agentTokenRouter)
  router.use(tenantExtrasRouter)
  router.use(crmRouter)
  router.use(createCompanyMatrixRouter(store))

  return router
}
