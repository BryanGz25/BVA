import { requireActiveSubscription } from '../middlewares/requireActiveSubscription.js'
import express, { Router } from 'express'
import { tenantConsents } from '../controllers/accountController.js'
import { consentSummary } from '../controllers/adminConsentController.js'
import {
  createSubscription, listPayments, listSubscriptions, registerSubscriptionPayment, revenue, updatePayment, updateSubscription,
} from '../controllers/adminSubscriptionController.js'
import { myStatement, mySubscriptions, postPlanPaypal, postPlanPaypalConfirm } from '../controllers/billingController.js'
import { updateBranding } from '../controllers/brandingController.js'
import { deleteFile, downloadFile, listFiles, uploadFile } from '../controllers/fileController.js'
import { listLegal, publishLegal } from '../controllers/legalController.js'
import { runClientFollowUp } from '../controllers/platformAgentController.js'
import { createPlatformNote, listPlatformNotes, updatePlatformNote } from '../controllers/platformNoteController.js'
import { getReceivedInvoice, listReceivedInvoices, reviewReceivedInvoice } from '../controllers/receivedInvoiceController.js'
import { listRoles } from '../controllers/rolesController.js'
import {
  createSocialPost, deleteSocialPost, listSocialPosts, reviewSocialPost, submitSocialPost, updateSocialPost,
} from '../controllers/socialPostController.js'
import { noStore } from '../middlewares/httpSecurity.js'
import { makeLimiter, type createRateLimiters, type RateLimitStoreFactory } from '../middlewares/rateLimiters.js'
import { requireModule, requireRole, requireSuperAdmin } from '../middlewares/requireRole.js'
import { adminPolicy } from '../middlewares/adminPolicy.js'
import { verifyToken } from '../middlewares/verifyToken.js'
import { validateBody, validateIds, validateParams, validateQuery } from '../middlewares/validateRequest.js'
import * as subsV from '../validators/subscriptions.js'
import { confirmPlanSchema } from '../validators/planPayments.js'
import * as legalV from '../validators/legal.js'
import * as notesV from '../validators/platformNotes.js'
import * as invoicesV from '../validators/invoices.js'
import { brandingOptions, brandingSchema } from '../validators/branding.js'
import { agentInputSchema } from '../validators/agents.js'
import * as socialV from '../validators/social.js'
import { uploadSchema } from '../validators/files.js'
import { pageSchema } from '../validators/common.js'

/** Se monta dentro de /api/admin, después de exigir la sesión de super administrador. */
export const adminMatrixRouter = validateIds(Router())
adminMatrixRouter.get('/roles', listRoles)
adminMatrixRouter.get('/subscriptions', validateQuery(subsV.subscriptionListSchema), listSubscriptions)
adminMatrixRouter.post('/subscriptions', validateBody(subsV.newSubscriptionSchema, subsV.newSubscriptionOptions), createSubscription)
adminMatrixRouter.patch('/subscriptions/:id', validateBody(subsV.subscriptionChangesSchema, subsV.subscriptionChangesOptions), updateSubscription)
adminMatrixRouter.post('/subscriptions/:id/payments', validateBody(subsV.newPaymentSchema, subsV.newPaymentOptions), registerSubscriptionPayment)
adminMatrixRouter.get('/payments', validateQuery(subsV.paymentListSchema), listPayments)
adminMatrixRouter.patch('/payments/:id', validateBody(subsV.paymentResolutionSchema, subsV.paymentResolutionOptions), updatePayment)
adminMatrixRouter.get('/revenue', revenue)
adminMatrixRouter.get('/legal', listLegal)
adminMatrixRouter.put('/legal/:documento', validateParams(legalV.legalDocumentParams), validateBody(legalV.legalVersionSchema), publishLegal)
adminMatrixRouter.get('/consents/summary', consentSummary)

/** /api/platform — herramientas internas de BVA: solo super administrador. */
export function createPlatformRouter(limiters: ReturnType<typeof createRateLimiters>, store?: RateLimitStoreFactory) {
  const router = validateIds(Router())
  router.use(noStore, verifyToken, requireSuperAdmin, limiters.admin, adminPolicy('platform'))
  router.get('/notes', validateQuery(notesV.noteListSchema), listPlatformNotes)
  router.post('/notes', validateBody(notesV.newNoteSchema), createPlatformNote)
  router.patch('/notes/:id', validateBody(notesV.noteChangesSchema), updatePlatformNote)
  // Facturas que n8n recibió en el buzón de BVA.
  router.get('/invoices', validateQuery(invoicesV.receivedInvoiceListSchema), listReceivedInvoices)
  router.get('/invoices/:id', getReceivedInvoice)
  router.patch('/invoices/:id', validateBody(invoicesV.invoiceReviewSchema), reviewReceivedInvoice)
  // Cada ejecución gasta saldo del proveedor de IA.
  const runs = makeLimiter({ name: 'platformRuns', windowMs: 60_000, limit: 10 }, store)
  router.post('/agents/clients/run', runs, validateBody(agentInputSchema), runClientFollowUp)
  return router
}

/** Rutas de empresa de la matriz de permisos. Se monta después de verifyToken. */
export function createCompanyMatrixRouter(store?: RateLimitStoreFactory) {
  const router = validateIds(Router())
  const managers = requireRole('owner', 'admin')
  const team = requireRole('owner', 'admin', 'agent')
  const governance = requireRole('owner', 'admin', 'viewer')

  router.get('/roles', governance, listRoles)
  router.get('/subscriptions', managers, mySubscriptions)
  router.get('/billing/statement', managers, myStatement)
  // Pagar el plan con PayPal: sin requireActiveSubscription, porque sirve justamente para ponerse al día.
  const planPayments = makeLimiter({ name: 'planPayments', windowMs: 60_000, limit: 10, keyGenerator: (req) => `tenant:${req.user?.tenantId ?? 'none'}` }, store)
  router.post('/billing/plan/paypal', managers, planPayments, postPlanPaypal)
  router.post('/billing/plan/paypal/confirm', managers, planPayments, validateBody(confirmPlanSchema), postPlanPaypalConfirm)
  router.patch('/tenant/branding', managers, validateBody(brandingSchema, brandingOptions), updateBranding)
  router.get('/consents', governance, validateQuery(pageSchema), tenantConsents)

  // Redes sociales: parte del módulo de promociones y campañas.
  const social = requireModule('campaigns')
  router.get('/social-posts', social, team, validateQuery(socialV.postListSchema), listSocialPosts)
  router.post('/social-posts', social, team, requireActiveSubscription, validateBody(socialV.newPostSchema), createSocialPost)
  router.patch('/social-posts/:id', social, team, requireActiveSubscription, validateBody(socialV.postChangesSchema, socialV.postChangesOptions), updateSocialPost)
  router.post('/social-posts/:id/submit', social, team, requireActiveSubscription, submitSocialPost)
  router.post('/social-posts/:id/approve', social, managers, requireActiveSubscription, validateBody(socialV.postReviewSchema), reviewSocialPost)
  router.delete('/social-posts/:id', social, managers, requireActiveSubscription, deleteSocialPost)

  const files = requireModule('ai_agents')
  const uploads = makeLimiter(
    { name: 'uploads', windowMs: 60_000, limit: 30, keyGenerator: (req) => `tenant:${req.user?.tenantId ?? 'none'}` },
    store,
  )
  router.get('/files', files, requireRole('owner', 'admin', 'agent', 'viewer'), validateQuery(pageSchema), listFiles)
  // El cuerpo grande se lee solo aquí, después de comprobar sesión, módulo, rol y límite.
  router.post('/files', files, team, requireActiveSubscription, uploads, express.json({ limit: '3mb', strict: true }), validateBody(uploadSchema), uploadFile)
  router.get('/files/:id/download', files, team, downloadFile)
  router.delete('/files/:id', files, managers, requireActiveSubscription, deleteFile)

  return router
}
