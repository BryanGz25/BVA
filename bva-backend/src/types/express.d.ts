/** Cuenta autenticada que `verifyToken` deja en `req.user`. Todo sale de la sesión del servidor. */
export type AuthUser = {
  id: string
  kind: 'super_admin' | 'user'
  /** null para el super administrador (no pertenece a ninguna empresa). */
  tenantId: string | null
  role: string
  sessionId: string
  /** Correo, para la bitácora. */
  label: string
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser
    }
  }
}
