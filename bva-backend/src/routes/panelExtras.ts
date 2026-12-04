import { Router } from 'express'
import { getAgentLicenses, setAgentLicenses } from '../controllers/adminAgentLicenseController.js'
import { addTenantRequestNote, getRequestFollowUp, listAssignees, updateTenantRequest } from '../controllers/tenantRequestController.js'
import { exchangeRate, weather } from '../controllers/externalDataController.js'
import { requireRole } from '../middlewares/requireRole.js'
import { validateBody, validateIds, validateQuery } from '../middlewares/validateRequest.js'
import { weatherSchema } from '../validators/externalData.js'
import { agentLicensesSchema } from '../validators/agentLicenses.js'
import * as requestsV from '../validators/tenantRequests.js'

/**
 * Licencias de agentes por empresa. Se monta dentro de /api/admin, después de exigir la sesión
 * de super administrador (ver routes/index.ts).
 */
export const adminAgentLicenseRouter = validateIds(Router())
adminAgentLicenseRouter.get('/tenants/:id/agent-licenses', getAgentLicenses)
adminAgentLicenseRouter.put('/tenants/:id/agent-licenses', validateBody(agentLicensesSchema), setAgentLicenses)

/**
 * Rutas del panel de empresas con sesión (van después de verifyToken). El tenant sale siempre de la sesión.
 * - Seguimiento de solicitudes (RF-16): owner, admin y agent. El visor no ve datos de clientes.
 * - Tipo de cambio y clima (RF-07, RF-18): cualquier rol con sesión.
 */
export const tenantExtrasRouter = validateIds(Router())
const handlers = requireRole('owner', 'admin', 'agent')
tenantExtrasRouter.get('/tenant/assignees', handlers, listAssignees)
tenantExtrasRouter.get('/tenant/requests/:id', handlers, getRequestFollowUp)
tenantExtrasRouter.patch('/tenant/requests/:id', handlers, validateBody(requestsV.tenantRequestChangesSchema, requestsV.tenantRequestChangesOptions), updateTenantRequest)
tenantExtrasRouter.post('/tenant/requests/:id/notes', handlers, validateBody(requestsV.tenantRequestNoteSchema), addTenantRequestNote)
tenantExtrasRouter.get('/fx/bccr', exchangeRate)
tenantExtrasRouter.get('/weather', validateQuery(weatherSchema), weather)
