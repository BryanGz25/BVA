import { requireActiveSubscription } from '../middlewares/requireActiveSubscription.js'
import express, { Router } from 'express'
import { tenantConsents } from '../controllers/accountController.js'
import { consentSummary } from '../controllers/adminConsentController.js'
import {
  createSubscription, listPayments, listSubscriptions, registerSubscriptionPayment, revenue, updatePayment, updateSubscription,
} from '../controllers/adminSubscriptionController.js'
import { myStatement, mySubscriptions } from '../controllers/billingController.js'
import { updateBranding } from '../controllers/brandingController.js'
import { deleteFile, downloadFile, listFiles, uploadFile } from '../controllers/fileController.js'
import { listLegal, publishLegal } from '../controllers/legalController.js'
import { runClientFollowUp } from '../controllers/platformAgentController.js'
import { createPlatformNote, listPlatformNotes, updatePlatformNote } from '../controllers/platformNoteController.js'
import { listRoles } from '../controllers/rolesController.js'
import {
  createSocialPost, deleteSocialPost, listSocialPosts, reviewSocialPost, submitSocialPost, updateSocialPost,
} from '../controllers/socialPostController.js'
import { noStore } from '../middlewares/httpSecurity.js'
import { makeLimiter, type createRateLimiters, type RateLimitStoreFactory } from '../middlewares/rateLimiters.js'
import { requireModule, requireRole, requireSuperAdmin } from '../middlewares/requireRole.js'
import { verifyToken } from '../middlewares/verifyToken.js'

/** Se monta dentro de /api/admin, después de exigir la sesión de super administrador. */
export const adminMatrixRouter = Router()
adminMatrixRouter.get('/roles', listRoles)
adminMatrixRouter.get('/subscriptions', listSubscriptions)
adminMatrixRouter.post('/subscriptions', createSubscription)
adminMatrixRouter.patch('/subscriptions/:id', updateSubscription)
adminMatrixRouter.post('/subscriptions/:id/payments', registerSubscriptionPayment)
adminMatrixRouter.get('/payments', listPayments)
adminMatrixRouter.patch('/payments/:id', updatePayment)
adminMatrixRouter.get('/revenue', revenue)
adminMatrixRouter.get('/legal', listLegal)
adminMatrixRouter.put('/legal/:documento', publishLegal)
adminMatrixRouter.get('/consents/summary', consentSummary)

/** /api/platform — herramientas internas de BVA: solo super administrador. */
export function createPlatformRouter(limiters: ReturnType<typeof createRateLimiters>, store?: RateLimitStoreFactory) {
  const router = Router()
  router.use(noStore, verifyToken, requireSuperAdmin, limiters.admin)
  router.get('/notes', listPlatformNotes)
  router.post('/notes', createPlatformNote)
  router.patch('/notes/:id', updatePlatformNote)
  // Cada ejecución gasta saldo del proveedor de IA.
  const runs = makeLimiter({ name: 'platformRuns', windowMs: 60_000, limit: 10 }, store)
  router.post('/agents/clients/run', runs, runClientFollowUp)
  return router
}

/** Rutas de empresa de la matriz de permisos. Se monta después de verifyToken. */
export function createCompanyMatrixRouter(store?: RateLimitStoreFactory) {
  const router = Router()
  const managers = requireRole('owner', 'admin')
  const team = requireRole('owner', 'admin', 'agent')
  const governance = requireRole('owner', 'admin', 'viewer')

  router.get('/roles', governance, listRoles)
  router.get('/subscriptions', managers, mySubscriptions)
  router.get('/billing/statement', managers, myStatement)
  router.patch('/tenant/branding', managers, updateBranding)
  router.get('/consents', governance, tenantConsents)

  // Redes sociales: parte del módulo de promociones y campañas.
  const social = requireModule('campaigns')
  router.get('/social-posts', social, team, listSocialPosts)
  router.post('/social-posts', social, team, requireActiveSubscription, createSocialPost)
  router.patch('/social-posts/:id', social, team, requireActiveSubscription, updateSocialPost)
  router.post('/social-posts/:id/submit', social, team, requireActiveSubscription, submitSocialPost)
  router.post('/social-posts/:id/approve', social, managers, requireActiveSubscription, reviewSocialPost)
  router.delete('/social-posts/:id', social, managers, requireActiveSubscription, deleteSocialPost)

  const files = requireModule('ai_agents')
  const uploads = makeLimiter(
    { name: 'uploads', windowMs: 60_000, limit: 30, keyGenerator: (req) => `tenant:${req.user?.tenantId ?? 'none'}` },
    store,
  )
  router.get('/files', files, requireRole('owner', 'admin', 'agent', 'viewer'), listFiles)
  // El cuerpo grande se lee solo aquí, después de comprobar sesión, módulo, rol y límite.
  router.post('/files', files, team, requireActiveSubscription, uploads, express.json({ limit: '3mb', strict: true }), uploadFile)
  router.get('/files/:id/download', files, team, downloadFile)
  router.delete('/files/:id', files, managers, requireActiveSubscription, deleteFile)

  return router
}
