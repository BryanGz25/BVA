import { Router } from 'express'
import { listRules, saveRule, deleteRule } from '../controllers/wahaRuleController.js'
import { listMessages, setHandled } from '../controllers/wahaMessageController.js'
import { requireRole } from '../middlewares/requireRole.js'
import { validateBody, validateIds, validateQuery } from '../middlewares/validateRequest.js'
import { pageSchema } from '../validators/common.js'
import { wahaHandledSchema, wahaMessageListSchema, wahaRuleSchema } from '../validators/whatsapp.js'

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
