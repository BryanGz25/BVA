import { Router, type RequestHandler } from 'express'
import {
  changePassword,
  forgotPassword,
  myConsents,
  resetPassword,
  tenantConsents,
  tenantDeletionRequests,
  updateMe,
} from '../controllers/accountController.js'
import { registerTenant } from '../controllers/registrationController.js'
import { sendUserReset, updateUser } from '../controllers/teamController.js'
import { noStore } from '../middlewares/httpSecurity.js'
import type { createRateLimiters } from '../middlewares/rateLimiters.js'
import { requireRole } from '../middlewares/requireRole.js'
import { verifyToken } from '../middlewares/verifyToken.js'
import { validateBody } from '../middlewares/validateBody.js'
import { forgotSchema, profileSchema, resetSchema } from '../validators/auth.js'
import { requireChanges, userChangesSchema } from '../validators/users.js'
import { HttpError } from '../utils/httpError.js'
import { bodyOf } from '../utils/validate.js'

type Limiters = ReturnType<typeof createRateLimiters>

/** PATCH /users/:id/role (matriz de permisos): solo cambia el rol. */
const onlyRole: RequestHandler = (req, _res, next) => {
  const { role } = bodyOf(req)
  if (role === undefined) return next(new HttpError(400, 'Rol: valor no válido'))
  req.body = { role }
  return next()
}

/**
 * Cuenta, equipo, registro y consentimientos. Se monta en /api antes de las rutas con sesión:
 * las públicas llevan límite por IP y las privadas exigen verifyToken en cada ruta.
 */
export function createAccountRouter(limiters: Limiters) {
  const router = Router()
  const session = [noStore, verifyToken]
  const managers = requireRole('owner', 'admin')
  const governance = requireRole('owner', 'admin', 'viewer')

  // ── Públicas ──
  router.post('/tenants/register', noStore, limiters.publicForm, registerTenant)
  router.post('/auth/forgot', noStore, limiters.publicForm, validateBody(forgotSchema), forgotPassword)
  router.post('/auth/reset', noStore, limiters.login, validateBody(resetSchema), resetPassword)

  // ── Perfil propio ──
  router.patch('/auth/me', ...session, validateBody(profileSchema), updateMe)
  router.post('/auth/password', ...session, limiters.login, changePassword)
  router.get('/account/consents', ...session, myConsents)

  // ── Equipo ──
  const changes = validateBody(userChangesSchema, { check: requireChanges })
  router.patch('/users/:id', ...session, managers, changes, updateUser)
  router.post('/users/:id/reset-password', ...session, managers, sendUserReset)
  router.patch('/users/:id/role', ...session, managers, onlyRole, changes, updateUser)

  // ── Gobernanza de la empresa (owner, admin y auditor) ──
  router.get('/tenant/consents', ...session, governance, tenantConsents)
  router.get('/tenant/deletion-requests', ...session, governance, tenantDeletionRequests)

  return router
}
