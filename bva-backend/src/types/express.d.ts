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
  /** Solo super administrador: su rol dentro del equipo de BVA (se relee en cada petición). */
  adminRole?: 'owner' | 'support' | 'finance' | 'readonly'
}

/**
 * Quién pide ejecutar un agente (`verifyAgentAuth`): un usuario con su sesión (JWT)
 * o un token de agente creado desde la plataforma.
 */
export type AgentCaller =
  | { kind: 'user'; tenantId: string; userId: string; role: string }
  | { kind: 'token'; tenantId: string; tokenId: string; scopes: string[] }

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser
      agentCaller?: AgentCaller
      /** Id de la petición (middleware `requestId`), también en la cabecera X-Request-Id. */
      requestId?: string
    }
  }
}
