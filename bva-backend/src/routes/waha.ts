import { Router } from 'express'
import { listRules, saveRule, deleteRule } from '../controllers/wahaRuleController.js'
import { listMessages, setHandled } from '../controllers/wahaMessageController.js'
import { getChatMessages, getChats, patchChat, postChatMessage } from '../controllers/wahaChatController.js'
import {
  adminConnect, adminDisconnect, adminGetQr, adminGetWhatsapp, adminPutWhatsapp,
  getConnection, getQr, patchConnection, postConnect, postDisconnect,
} from '../controllers/wahaConnectionController.js'
import { requireRole } from '../middlewares/requireRole.js'
import { validateBody, validateIds, validateQuery } from '../middlewares/validateRequest.js'
import { pageSchema } from '../validators/common.js'
import {
  adminWhatsappSchema, wahaChatPageSchema, wahaChatSchema, wahaHandledSchema, wahaMessageListSchema, wahaPurposeSchema, wahaReplySchema, wahaRuleSchema,
} from '../validators/whatsapp.js'

export const wahaRouter = validateIds(Router())
wahaRouter.use('/waha/rules', requireRole('owner', 'admin'))
wahaRouter.get('/waha/rules', validateQuery(pageSchema), listRules)
wahaRouter.post('/waha/rules', validateBody(wahaRuleSchema), saveRule)
wahaRouter.patch('/waha/rules/:id', validateBody(wahaRuleSchema), saveRule)
wahaRouter.delete('/waha/rules/:id', deleteRule)

// Bandeja: números y textos de clientes. El auditor (viewer) no ve datos personales.
wahaRouter.use('/waha/messages', requireRole('owner', 'admin', 'agent'))
wahaRouter.get('/waha/messages', validateQuery(wahaMessageListSchema), listMessages)
wahaRouter.patch('/waha/messages/:id', validateBody(wahaHandledSchema), setHandled)

// Vista de chats: mismas personas que la bandeja.
wahaRouter.use('/waha/chats', requireRole('owner', 'admin', 'agent'))
wahaRouter.get('/waha/chats', getChats)
wahaRouter.get('/waha/chats/:chatId/messages', validateQuery(wahaChatPageSchema), getChatMessages)
wahaRouter.post('/waha/chats/:chatId/messages', validateBody(wahaReplySchema), postChatMessage)
wahaRouter.patch('/waha/chats/:chatId', validateBody(wahaChatSchema), patchChat)

// Conexión del número: solo dueño y administrador.
wahaRouter.use('/waha/connection', requireRole('owner', 'admin'))
wahaRouter.get('/waha/connection', getConnection)
wahaRouter.patch('/waha/connection', validateBody(wahaPurposeSchema), patchConnection)
wahaRouter.post('/waha/connection/start', postConnect)
wahaRouter.get('/waha/connection/qr', getQr)
wahaRouter.post('/waha/connection/logout', postDisconnect)

/** Servicio de WhatsApp por empresa en /api/admin (después de exigir super administrador). */
export const adminWahaRouter = validateIds(Router())
adminWahaRouter.get('/tenants/:id/whatsapp', adminGetWhatsapp)
adminWahaRouter.put('/tenants/:id/whatsapp', validateBody(adminWhatsappSchema), adminPutWhatsapp)
adminWahaRouter.post('/tenants/:id/whatsapp/start', adminConnect)
adminWahaRouter.get('/tenants/:id/whatsapp/qr', adminGetQr)
adminWahaRouter.post('/tenants/:id/whatsapp/logout', adminDisconnect)
