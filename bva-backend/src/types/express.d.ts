/** Usuario autenticado que `verifyToken` deja en `req.user`. */
export type AuthUser = { id: string; tenantId: string; role: string }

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
    }
  }
}
