import { Router, type RequestHandler } from 'express'
import { getTicket, listAssignees, listTickets, replyTicket, updateTicket } from '../controllers/adminTicketController.js'
import { getSettings, resetPricing, saveDecorSettings, savePricing, saveSupportSettings } from '../controllers/adminSettingsController.js'
import { createTicket, getMyTicket, listMyTickets, replyMyTicket, resolveMyTicket } from '../controllers/supportTicketController.js'
import { validateBody, validateIds, validateQuery } from '../middlewares/validateRequest.js'
import * as settingsV from '../validators/settings.js'
import * as ticketsV from '../validators/supportTickets.js'

/** Bandeja de soporte y configuración. Va dentro de /api/admin, después de la sesión y la política de roles. */
export const adminSupportRouter = validateIds(Router())
adminSupportRouter.get('/support/tickets', validateQuery(ticketsV.adminTicketListSchema), listTickets)
adminSupportRouter.get('/support/tickets/:id', getTicket)
adminSupportRouter.get('/support/assignees', listAssignees)
adminSupportRouter.patch('/support/tickets/:id', validateBody(ticketsV.adminTicketChangesSchema, ticketsV.adminTicketChangesOptions), updateTicket)
adminSupportRouter.post('/support/tickets/:id/messages', validateBody(ticketsV.adminReplySchema, ticketsV.adminReplyOptions), replyTicket)
adminSupportRouter.get('/settings', getSettings)
adminSupportRouter.put('/settings/pricing', validateBody(settingsV.pricingSchema, settingsV.pricingOptions), savePricing)
adminSupportRouter.delete('/settings/pricing', resetPricing)
adminSupportRouter.put('/settings/support', validateBody(settingsV.supportSettingsSchema), saveSupportSettings)
adminSupportRouter.put('/settings/decor', validateBody(settingsV.decorSettingsSchema), saveDecorSettings)

/**
 * Soporte desde el panel de la empresa (después de verifyToken). Cualquier rol puede pedir ayuda;
 * la empresa sale siempre de la sesión. `newTicketLimit` frena la apertura masiva de tickets.
 */
export function createTenantSupportRouter(newTicketLimit: RequestHandler) {
  const router = validateIds(Router())
  router.get('/tenant/support/tickets', validateQuery(ticketsV.tenantTicketListSchema), listMyTickets)
  router.post('/tenant/support/tickets', newTicketLimit, validateBody(ticketsV.newTicketSchema), createTicket)
  router.get('/tenant/support/tickets/:id', getMyTicket)
  router.post('/tenant/support/tickets/:id/messages', validateBody(ticketsV.tenantReplySchema), replyMyTicket)
  router.patch('/tenant/support/tickets/:id', validateBody(ticketsV.tenantTicketChangesSchema), resolveMyTicket)
  return router
}
