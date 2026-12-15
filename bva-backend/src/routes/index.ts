import { adminWahaRouter, wahaRouter } from './waha.js'
import { Router } from 'express'
import { listAdminRuns, listTenantUsers, updateTenantUser, sendTenantUserPasswordLink } from '../controllers/adminSupportController.js'
import { authMethods, cancelLoginStep, login, logout, me, myModules } from '../controllers/authController.js'
import { googleCallback, googleChoose, googlePending, googleResend, googleVerify, startGoogle } from '../controllers/googleAuthController.js'
import { adminMfaConfirm, adminMfaSetup, adminMfaVerify, adminRecoveryCodes } from '../controllers/adminAuthController.js'
import { createUser } from '../controllers/userController.js'
import { getTheme } from '../controllers/tenantController.js'
import { addTrackedMessage, createRequest, getSite, trackRequest } from '../controllers/publicController.js'
import { adminLogin, adminLogout, adminMe } from '../controllers/adminAuthController.js'
import {
  changeAdminPassword,
  createTeamMember,
  listTeam,
  resetTeamMemberTwoFactor,
  updateTeamMember,
} from '../controllers/adminTeamController.js'
import { adminPolicy } from '../middlewares/adminPolicy.js'
import { finance, smtpTest, system } from '../controllers/adminFinanceController.js'
import * as teamV from '../validators/adminTeam.js'
import { dashboard } from '../controllers/adminDashboardController.js'
import { catalogAlertList, metrics } from '../controllers/adminMetricsController.js'
import { listBroadcasts, previewBroadcast, sendBroadcast } from '../controllers/adminEmailController.js'
import { recordVisit } from '../controllers/visitController.js'
import { search } from '../controllers/adminSearchController.js'
import { exportTable } from '../controllers/adminExportController.js'
import * as adminToolsV from '../validators/adminTools.js'
import * as analyticsV from '../validators/analytics.js'
import { bulkTenantStatus, createTenant, getTenant, getTenantOverview, listTenants, moduleCatalog, setTenantModules, updateTenant } from '../controllers/adminTenantController.js'
import { listAuditLogs, listLogins } from '../controllers/adminAuditController.js'
import { createBlock, listBlocks, listSessions, releaseBlock, revokeSession } from '../controllers/adminSecurityController.js'
import { createCampaign, listCampaigns, pauseCampaign, updateCampaign } from '../controllers/adminCampaignController.js'
import { addMessage, addNote, getRequest, listRequests, updateRequest } from '../controllers/adminRequestController.js'
import { createAgent, getAgent, listAgents, pauseAgent, updateAgent } from '../controllers/adminAgentController.js'
import { createDeletionRequest, getMyTenant, listMyRequests, listUsers, myDeletionRequests } from '../controllers/tenantPanelController.js'
import { listDeletionRequests, resolveDeletionRequest } from '../controllers/adminGovernanceController.js'
import { verifyToken } from '../middlewares/verifyToken.js'
import { requireRole, requireSuperAdmin } from '../middlewares/requireRole.js'
import { getPlatformAgentValue } from '../controllers/agentValueController.js'
import { adminAgentValueSchema } from '../validators/agentValue.js'
import { blockedIpGuard, noStore } from '../middlewares/httpSecurity.js'
import { createRateLimiters, makeLimiter, type RateLimits, type RateLimitStoreFactory } from '../middlewares/rateLimiters.js'
import { config } from '../config/env.js'
import { demoStatus, runDemo } from '../controllers/demoController.js'
import { demoRunSchema } from '../validators/demo.js'
import { createAgentRouter, agentFollowUpRouter, agentResultsRouter, agentRunRouter, agentScheduleRouter, agentTokenRouter, supplierInvoiceRouter } from './agents.js'
import { adminAgentSalesRouter, agentStoreRouter } from './agentStore.js'
import { ready } from '../controllers/healthController.js'
import { createAccountRouter } from './account.js'
import { adminAgentLicenseRouter, tenantExtrasRouter } from './panelExtras.js'
import { crmRouter } from './crm.js'
import { adminMatrixRouter, createCompanyMatrixRouter, createPlatformRouter } from './matrix.js'
import { getPublicLegal } from '../controllers/legalController.js'
import { publicDecor, publicPricing } from '../controllers/adminSettingsController.js'
import { adminSupportRouter, createTenantSupportRouter } from './support.js'
import { validateBody, validateIds, validateQuery } from '../middlewares/validateRequest.js'
import { adminLoginSchema, emailCodeSchema, googleCallbackSchema, googleChooseSchema, loginSchema, mfaCodeSchema, recoveryRegenerationSchema } from '../validators/auth.js'
import { pageSchema } from '../validators/common.js'
import { adminRunListSchema } from '../validators/agentRuns.js'
import * as tenantsV from '../validators/tenants.js'
import * as securityV from '../validators/security.js'
import * as campaignsV from '../validators/campaigns.js'
import * as requestsV from '../validators/supportRequests.js'
import * as aiAgentsV from '../validators/aiAgents.js'
import * as governanceV from '../validators/governance.js'
import * as auditV from '../validators/audit.js'
import { publicRequestOptions, publicRequestSchema, trackMessageSchema, trackSchema } from '../validators/requests.js'
import { newUserSchema } from '../validators/users.js'
import { deletionRequestSchema } from '../validators/panel.js'

/** Todas las rutas de la API. Cada grupo declara qué middleware lo protege. */
export function createRouter(limits: Partial<RateLimits> = {}, store?: RateLimitStoreFactory) {
  const limiters = createRateLimiters(limits, store)
  const router = validateIds(Router())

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
  router.post('/requests', limiters.publicForm, validateBody(publicRequestSchema, publicRequestOptions), createRequest)
  router.post('/requests/track', noStore, limiters.tracking, validateBody(trackSchema), trackRequest)
  router.post('/requests/track/messages', noStore, limiters.tracking, limiters.publicForm, validateBody(trackMessageSchema), addTrackedMessage)
  router.get('/public/legal/:documento', getPublicLegal)
  router.get('/public/pricing', publicPricing)
  router.get('/public/decor', publicDecor)
  router.post('/visits', validateBody(analyticsV.visitSchema), recordVisit)

  // Demostración de los agentes: IA real con datos ficticios. Cada ejecución gasta saldo: tope por IP
  // (minuto y hora) además del tope diario y simultáneo del servicio.
  const demoMinute = makeLimiter({ name: 'agentDemoMinute', windowMs: 60_000, limit: config.demo.perMinute, message: { error: 'Demasiadas demostraciones seguidas. Espere un minuto.' } }, store)
  const demoHour = makeLimiter({ name: 'agentDemoHour', windowMs: 3_600_000, limit: config.demo.perHour, message: { error: 'Llegó al límite de demostraciones por hora. Intente más tarde.' } }, store)
  router.get('/public/agent-demo', noStore, demoStatus)
  router.post('/public/agent-demo/run', noStore, demoMinute, demoHour, validateBody(demoRunSchema), runDemo)

  // ── Cuenta, equipo, registro y consentimientos (públicas y con sesión) ──
  router.use(createAccountRouter(limiters))

  // ── Agentes de IA: aceptan la sesión de un usuario o un token de agente (bva_agt_...) ──
  router.use('/agents', noStore, createAgentRouter(store))

  // ── Ingreso de empresas ──
  router.post('/auth/login', noStore, limiters.login, validateBody(loginSchema), login)
  router.post('/auth/logout', noStore, verifyToken, logout)
  router.get('/auth/methods', noStore, authMethods)
  router.post('/auth/challenge/cancel', noStore, cancelLoginStep)
  // Inicio con Google (sin sesión todavía): la vuelta de Google llega por GET con state y PKCE.
  router.get('/auth/google/start', noStore, limiters.login, startGoogle)
  router.get('/auth/google/callback', noStore, limiters.login, validateQuery(googleCallbackSchema), googleCallback)
  router.get('/auth/google/pending', noStore, googlePending)
  router.post('/auth/google/choose', noStore, limiters.login, validateBody(googleChooseSchema), googleChoose)
  router.post('/auth/google/verify', noStore, limiters.login, validateBody(emailCodeSchema), googleVerify)
  router.post('/auth/google/resend', noStore, limiters.login, googleResend)

  // ── Super administrador ──
  const admin = validateIds(Router())
  admin.use(noStore)
  admin.post('/auth/login', limiters.login, validateBody(adminLoginSchema), adminLogin)
  // Segundo factor (antes de tener sesión): código de la app o de recuperación; primera vez, configurar.
  admin.post('/auth/mfa', limiters.login, validateBody(mfaCodeSchema), adminMfaVerify)
  admin.post('/auth/mfa/setup', limiters.login, adminMfaSetup)
  admin.post('/auth/mfa/confirm', limiters.login, validateBody(mfaCodeSchema), adminMfaConfirm)
  // De aquí en adelante: sesión válida de super administrador y límite por cuenta.
  admin.use(verifyToken, requireSuperAdmin, limiters.admin, adminPolicy('admin'))
  admin.post('/auth/logout', adminLogout)
  admin.post('/auth/mfa/recovery-codes', validateBody(recoveryRegenerationSchema), adminRecoveryCodes)
  admin.get('/auth/me', adminMe)
  admin.post('/auth/password', limiters.login, validateBody(teamV.adminPasswordSchema, teamV.adminPasswordOptions), changeAdminPassword)
  admin.get('/finance', finance)
  admin.get('/system', system)
  admin.post('/system/smtp-test', limiters.publicForm, smtpTest)
  admin.get('/team', listTeam)
  admin.post('/team', validateBody(teamV.newTeamMemberSchema), createTeamMember)
  admin.patch('/team/:id', validateBody(teamV.teamMemberChangesSchema, teamV.teamMemberChangesOptions), updateTeamMember)
  admin.delete('/team/:id/2fa', resetTeamMemberTwoFactor)
  admin.get('/dashboard', dashboard)
  admin.get('/metrics', metrics)
  admin.get('/agents/catalog-alerts', catalogAlertList)
  admin.get('/agents/value', validateQuery(adminAgentValueSchema), getPlatformAgentValue)
  admin.get('/search', validateQuery(adminToolsV.searchSchema), search)
  admin.get('/export', validateQuery(adminToolsV.exportSchema), exportTable)
  admin.get('/emails', validateQuery(pageSchema), listBroadcasts)
  admin.post('/emails/preview', validateBody(analyticsV.broadcastPreviewSchema), previewBroadcast)
  admin.post('/emails', validateBody(analyticsV.broadcastSchema), sendBroadcast)
  admin.get('/agent-runs', validateQuery(adminRunListSchema), listAdminRuns)
  admin.get('/tenants/:id/users', listTenantUsers)
  admin.patch('/tenants/:id/users/:userId', validateBody(governanceV.tenantUserStatusSchema, governanceV.tenantUserStatusOptions), updateTenantUser)
  admin.post('/tenants/:id/users/:userId/password-link', sendTenantUserPasswordLink)
  admin.get('/modules', moduleCatalog)
  admin.get('/tenants', validateQuery(tenantsV.tenantListSchema), listTenants)
  admin.post('/tenants', validateBody(tenantsV.newTenantSchema), createTenant)
  admin.post('/tenants/bulk-status', validateBody(tenantsV.bulkStatusSchema), bulkTenantStatus)
  admin.get('/tenants/:id', getTenant)
  admin.get('/tenants/:id/overview', getTenantOverview)
  admin.patch('/tenants/:id', validateBody(tenantsV.tenantChangesSchema, tenantsV.tenantChangesOptions), updateTenant)
  admin.put('/tenants/:id/modules', validateBody(tenantsV.tenantModulesSchema), setTenantModules)
  admin.get('/audit-logs', validateQuery(auditV.auditListSchema), listAuditLogs)
  admin.get('/logins', validateQuery(auditV.loginListSchema), listLogins)
  admin.get('/security/blocks', validateQuery(securityV.blockListSchema), listBlocks)
  admin.post('/security/blocks', validateBody(securityV.newBlockSchema), createBlock)
  admin.delete('/security/blocks/:id', releaseBlock)
  admin.get('/security/sessions', validateQuery(pageSchema), listSessions)
  admin.delete('/security/sessions/:sessionId', revokeSession)
  admin.get('/campaigns', validateQuery(campaignsV.campaignListSchema), listCampaigns)
  admin.post('/campaigns', validateBody(campaignsV.newCampaignSchema), createCampaign)
  admin.patch('/campaigns/:id', validateBody(campaignsV.campaignChangesSchema, campaignsV.campaignChangesOptions), updateCampaign)
  admin.delete('/campaigns/:id', pauseCampaign)
  admin.get('/requests', validateQuery(requestsV.requestListSchema), listRequests)
  admin.get('/requests/:id', getRequest)
  admin.patch('/requests/:id', validateBody(requestsV.requestChangesSchema, requestsV.requestChangesOptions), updateRequest)
  admin.post('/requests/:id/notes', validateBody(requestsV.requestNoteSchema), addNote)
  admin.post('/requests/:id/messages', validateBody(requestsV.requestNoteSchema), addMessage)
  admin.get('/ai-agents', validateQuery(aiAgentsV.aiAgentListSchema), listAgents)
  admin.post('/ai-agents', validateBody(aiAgentsV.newAiAgentSchema), createAgent)
  admin.get('/ai-agents/:id', getAgent)
  admin.patch('/ai-agents/:id', validateBody(aiAgentsV.aiAgentChangesSchema, aiAgentsV.aiAgentChangesOptions), updateAgent)
  admin.delete('/ai-agents/:id', pauseAgent)
  admin.get('/deletion-requests', validateQuery(governanceV.deletionListSchema), listDeletionRequests)
  admin.patch('/deletion-requests/:id', validateBody(governanceV.deletionResolutionSchema), resolveDeletionRequest)
  admin.use(adminAgentLicenseRouter)
  admin.use(adminWahaRouter)
  admin.use(adminAgentSalesRouter)
  admin.use(adminMatrixRouter)
  admin.use(adminSupportRouter)
  router.use('/admin', admin)

  // ── Herramientas internas de BVA (super administrador) ──
  router.use('/platform', createPlatformRouter(limiters, store))

  // ── Empresas (usuarios con sesión) ──
  router.use(noStore, verifyToken)
  router.get('/auth/me', me)
  router.get('/tenant', getMyTenant)
  router.get('/tenant/modules', myModules)
  // Datos personales de los clientes de la empresa: el visor no los ve.
  router.get('/tenant/requests', requireRole('owner', 'admin', 'agent'), validateQuery(pageSchema), listMyRequests)
  router.get('/users', requireRole('owner', 'admin', 'viewer'), listUsers)
  router.post('/users', requireRole('owner', 'admin'), validateBody(newUserSchema), createUser)
  router.get('/account/deletion-requests', myDeletionRequests)
  router.post('/account/deletion-requests', limiters.publicForm, validateBody(deletionRequestSchema), createDeletionRequest)
  router.use('/agent-runs', agentRunRouter)
  router.use('/agent-tokens', agentTokenRouter)
  router.use('/supplier-invoices', supplierInvoiceRouter)
  router.use('/agent-schedules', agentScheduleRouter)
  router.use('/agent-results', agentResultsRouter)
  router.use('/agent-follow-ups', agentFollowUpRouter)
  router.use(agentStoreRouter)
  router.use(tenantExtrasRouter)
  router.use(wahaRouter)
  router.use(crmRouter)
  router.use(createTenantSupportRouter(limiters.publicForm))
  router.use(createCompanyMatrixRouter(store))

  return router
}
