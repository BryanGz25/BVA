import type { Request, Response } from 'express'
import { MATRIX_ROLES, PERMISSIONS } from '../config/roles.js'

/** GET /api/roles y /api/admin/roles — roles y permisos, solo lectura. */
export function listRoles(_req: Request, res: Response): void {
  res.json({ roles: MATRIX_ROLES, permissions: PERMISSIONS })
}
