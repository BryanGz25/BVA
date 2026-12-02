import type { Request, Response } from 'express'
import { UniqueConstraintError } from 'sequelize'
import { AuditLog, User, ValidationError } from '../models/index.js'
import { validated } from '../middlewares/validateBody.js'
import type { newUserSchema } from '../validators/users.js'
import { auditContext } from '../utils/audit.js'
import { HttpError } from '../utils/httpError.js'

/**
 * POST /api/users  { email, password, fullName, role }
 * Solo owner o admin. El usuario se crea en el tenant del token, nunca en uno enviado
 * en el cuerpo: así nadie puede crear cuentas en el negocio de otro.
 * La contraseña se guarda solo como hash bcrypt.
 */
export async function createUser(req: Request, res: Response): Promise<void> {
  if (req.user?.kind !== 'user' || !req.user.tenantId) throw new HttpError(401, 'Inicie sesión para continuar')
  const { email, password, fullName, role, area } = validated<typeof newUserSchema>(res)
  // Un admin no puede crear owners: solo un owner da ese rol.
  if (role === 'owner' && req.user.role !== 'owner') {
    throw new HttpError(403, 'Solo el dueño puede crear otro dueño')
  }

  try {
    const user = await User.createUser({ tenantId: req.user.tenantId, email, password, fullName, role, area })
    // Crear cuentas (sobre todo owner o admin) es sensible: queda en la bitácora, sin datos secretos.
    await AuditLog.record(auditContext(req), {
      action: 'user.create',
      tenantId: req.user.tenantId,
      entityType: 'user',
      entityId: user.id,
      metadata: { role: user.role },
    })
    res.status(201).json({ user })
  } catch (error) {
    if (error instanceof ValidationError) throw new HttpError(400, error.message)
    if (error instanceof UniqueConstraintError) {
      throw new HttpError(409, 'Ese correo ya está registrado')
    }
    throw error
  }
}
