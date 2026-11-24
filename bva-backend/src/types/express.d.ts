/** Usuario autenticado que `verifyToken` deja en `req.user`. */
export type AuthUser = { id: string; tenantId: string; role: string }

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser
    }
  }
}
