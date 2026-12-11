import type { RequestHandler } from 'express'
import type { AdminRole } from '../models/SuperAdmin.js'
import { HttpError } from '../utils/httpError.js'

type Rule = { path: RegExp; write: readonly AdminRole[]; read?: readonly AdminRole[] }

const ALL: readonly AdminRole[] = ['owner', 'support', 'finance', 'readonly']
const ONLY_OWNER: readonly AdminRole[] = ['owner']

/**
 * Qué rol del equipo de BVA puede cambiar cada parte del panel (la primera regla que coincide manda).
 * Leer está permitido a todos salvo donde `read` diga otra cosa. Lo que no aparece, solo el dueño.
 */
export const ADMIN_RULES: Record<'admin' | 'platform', readonly Rule[]> = {
  admin: [
    // La cuenta propia (salir, contraseña, segundo factor) la maneja cada quien.
    { path: /^\/auth\//, write: ALL },
    { path: /^\/team(\/|$)/, write: ONLY_OWNER, read: ONLY_OWNER },
    { path: /^\/tenants\/[^/]+\/agent-licenses$/, write: ['owner', 'finance'] },
    { path: /^\/(subscriptions|payments|agent-sales)(\/|$)/, write: ['owner', 'finance'] },
    { path: /^\/(tenants|requests|emails|security|deletion-requests|campaigns|system|support)(\/|$)/, write: ['owner', 'support'] },
  ],
  platform: [
    { path: /^\/notes(\/|$)/, write: ['owner', 'support', 'finance'] },
    { path: /^\/invoices(\/|$)/, write: ['owner', 'finance'] },
    { path: /^\/agents\//, write: ['owner', 'support'] },
  ],
}

const READS = new Set(['GET', 'HEAD', 'OPTIONS'])

/** ¿Puede este rol hacer esta petición? (se usa también para decirle a la web qué mostrar). */
export function adminCan(area: keyof typeof ADMIN_RULES, role: AdminRole, method: string, path: string): boolean {
  const rule = ADMIN_RULES[area].find((r) => r.path.test(path))
  if (READS.has(method.toUpperCase())) return (rule?.read ?? ALL).includes(role)
  return (rule?.write ?? ONLY_OWNER).includes(role)
}

/** Va después de requireSuperAdmin: aplica el rol del equipo a cada petición. */
export const adminPolicy =
  (area: keyof typeof ADMIN_RULES): RequestHandler =>
  (req, _res, next) =>
    adminCan(area, req.user?.adminRole ?? 'readonly', req.method, req.path)
      ? next()
      : next(new HttpError(403, 'Su rol en el equipo de BVA no permite esta acción', { code: 'admin_role' }))
