import { Router } from 'express'
import { listRules, saveRule, deleteRule } from '../controllers/wahaRuleController.js'
import { requireRole } from '../middlewares/requireRole.js'
import { validateBody, validateIds, validateQuery } from '../middlewares/validateRequest.js'
import { pageSchema } from '../validators/common.js'
import { wahaRuleSchema } from '../validators/whatsapp.js'

export const wahaRouter = validateIds(Router())
wahaRouter.use('/waha/rules', requireRole('owner', 'admin'))
wahaRouter.get('/waha/rules', validateQuery(pageSchema), listRules)
wahaRouter.post('/waha/rules', validateBody(wahaRuleSchema), saveRule)
wahaRouter.patch('/waha/rules/:id', validateBody(wahaRuleSchema), saveRule)
wahaRouter.delete('/waha/rules/:id', deleteRule)
