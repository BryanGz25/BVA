import type { Request, Response } from 'express'
import { UniqueConstraintError } from 'sequelize'
import { AuditLog, User, ValidationError } from '../models/index.js'
import type { UserArea } from '../models/User.js'
import { auditContext } from '../utils/audit.js'
import { HttpError } from '../utils/httpError.js'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * POST /api/users  { email, password, fullName, role }
 * Solo owner o admin. El usuario se crea en el tenant del token, nunca en uno enviado
 * en el cuerpo: así nadie puede crear cuentas en el negocio de otro.
 * La contraseña se guarda solo como hash bcrypt.
 */
export async function createUser(req: Request, res: Response): Promise<void> {
  if (req.user?.kind !== 'user' || !req.user.tenantId) throw new HttpError(401, 'Inicie sesión para continuar')
  const { email, password, fullName, role, area } = (req.body ?? {}) as Record<string, unknown>
  if (typeof email !== 'string' || !EMAIL.test(email) || email.length > 254) {
    throw new HttpError(400, 'Correo no válido')
  }
  if (typeof fullName !== 'string' || !fullName.trim() || fullName.length > 120) {
    throw new HttpError(400, 'Indique el nombre completo')
  }
  if (typeof password !== 'string') throw new HttpError(400, 'Indique la contraseña')
  if (role !== undefined && typeof role !== 'string') throw new HttpError(400, 'Rol no válido')
  if (area !== undefined && area !== null && typeof area !== 'string') throw new HttpError(400, 'Área no válida')
  // Un admin no puede crear owners: solo un owner da ese rol.
  if (role === 'owner' && req.user.role !== 'owner') {
    throw new HttpError(403, 'Solo el dueño puede crear otro dueño')
  }

  try {
    const user = await User.createUser({ tenantId: req.user.tenantId, email, password, fullName, role, area: (area || null) as UserArea | null })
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
