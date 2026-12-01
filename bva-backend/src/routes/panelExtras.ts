import { Router } from 'express'
import { getAgentLicenses, setAgentLicenses } from '../controllers/adminAgentLicenseController.js'
import { addTenantRequestNote, getRequestFollowUp, listAssignees, updateTenantRequest } from '../controllers/tenantRequestController.js'
import { exchangeRate, weather } from '../controllers/externalDataController.js'
import { requireRole } from '../middlewares/requireRole.js'

/**
 * Licencias de agentes por empresa. Se monta dentro de /api/admin, después de exigir la sesión
 * de super administrador (ver routes/index.ts).
 */
export const adminAgentLicenseRouter = Router()
adminAgentLicenseRouter.get('/tenants/:id/agent-licenses', getAgentLicenses)
adminAgentLicenseRouter.put('/tenants/:id/agent-licenses', setAgentLicenses)

/**
 * Rutas del panel de empresas con sesión (van después de verifyToken). El tenant sale siempre de la sesión.
 * - Seguimiento de solicitudes (RF-16): owner, admin y agent. El visor no ve datos de clientes.
 * - Tipo de cambio y clima (RF-07, RF-18): cualquier rol con sesión.
 */
export const tenantExtrasRouter = Router()
const handlers = requireRole('owner', 'admin', 'agent')
tenantExtrasRouter.get('/tenant/assignees', handlers, listAssignees)
tenantExtrasRouter.get('/tenant/requests/:id', handlers, getRequestFollowUp)
tenantExtrasRouter.patch('/tenant/requests/:id', handlers, updateTenantRequest)
tenantExtrasRouter.post('/tenant/requests/:id/notes', handlers, addTenantRequestNote)
tenantExtrasRouter.get('/fx/bccr', exchangeRate)
tenantExtrasRouter.get('/weather', weather)
