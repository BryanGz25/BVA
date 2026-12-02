import { Router } from 'express'
import { listRules, saveRule, deleteRule } from '../controllers/wahaRuleController.js'
import { requireRole } from '../middlewares/requireRole.js'

export const wahaRouter = Router()
wahaRouter.use('/waha/rules', requireRole('owner', 'admin'))
wahaRouter.get('/waha/rules', listRules)
wahaRouter.post('/waha/rules', saveRule)
wahaRouter.patch('/waha/rules/:id', saveRule)
wahaRouter.delete('/waha/rules/:id', deleteRule)
