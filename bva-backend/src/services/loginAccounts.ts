/**
 * Ingreso con solo correo y contraseña (sin identificador del negocio).
 * Un correo puede tener cuenta en varios negocios y también en el equipo de BVA: se buscan todas y
 * gana la única cuya contraseña coincide. Si coinciden varias, se pide elegir el negocio, y los
 * nombres solo se muestran después de validar la contraseña.
 */
import type { Request, Response } from 'express'
import { Op } from 'sequelize'
import { SuperAdmin, normalizeEmail } from '../models/SuperAdmin.js'
import { Tenant } from '../models/Tenant.js'
import { User } from '../models/User.js'
import { loginWithPassword, rejectLogin, type LoginInput } from '../utils/loginFlow.js'
import { matchesPassword } from '../utils/password.js'
import { checkAdminSecondFactor } from './adminTwoFactor.js'

/** Tope de cuentas por correo que se revisan en un ingreso (cada una cuesta un bcrypt). */
const MAX_CANDIDATES = 10

type Candidate =
  | { kind: 'user'; record: User; tenant: Tenant; input: LoginInput }
  | { kind: 'super_admin'; record: SuperAdmin; tenant: null; input: LoginInput }

export type LoginResult =
  | { kind: 'user'; record: User }
  | { kind: 'super_admin'; record: SuperAdmin }
  | { kind: 'choose'; tenants: { slug: string | null; name: string }[] }

/** Cuentas activas o no de ese correo, en negocios en prueba o activos (y la de BVA si existe). */
async function candidates(email: string, tenantSlug: string | null, code: string | null): Promise<Candidate[]> {
  const users = await User.scope('withPassword').findAll({ where: { email }, limit: MAX_CANDIDATES })
  const tenants = users.length
    ? await Tenant.findAll({
        where: { id: users.map((u) => u.tenantId), status: { [Op.in]: ['trial', 'active'] }, ...(tenantSlug ? { slug: tenantSlug } : {}) },
      })
    : []
  const byId = new Map(tenants.map((t) => [String(t.id), t]))
  const list: Candidate[] = users.flatMap((record) => {
    const tenant = byId.get(String(record.tenantId))
    if (!tenant) return []
    const input: LoginInput = {
      kind: 'user', tenantId: tenant.id, identifier: email, password: undefined,
      account: { id: record.id, passwordHash: record.passwordHash, active: record.status === 'active', role: record.role, label: record.email },
    }
    return [{ kind: 'user' as const, record, tenant, input }]
  })
  // Al elegir un negocio ya no entra la cuenta del equipo de BVA.
  const admin = tenantSlug ? null : await SuperAdmin.findForLogin(email)
  if (admin) {
    list.push({
      kind: 'super_admin', record: admin, tenant: null,
      input: {
        kind: 'super_admin', tenantId: null, identifier: email, password: undefined,
        account: { id: admin.id, passwordHash: admin.passwordHash, active: admin.status === 'active', role: 'super_admin', label: admin.email },
        // El segundo factor también rige aquí: este ingreso no es un atajo para saltarlo.
        secondFactor: async () => checkAdminSecondFactor(admin, code),
      },
    })
  }
  return list
}

/**
 * Valida el correo y la contraseña, aplica los bloqueos y abre la sesión de la cuenta que coincide.
 * Todo fallo lanza el mismo 401 (loginFlow). Con varias cuentas que coinciden no abre sesión: pide elegir.
 */
export async function loginByEmail(
  req: Request,
  res: Response,
  { email: rawEmail, password, tenantSlug, code = null }: { email: string; password: string; tenantSlug: string | null; code?: string | null },
): Promise<LoginResult> {
  const email = normalizeEmail(rawEmail)
  const all = (await candidates(email, tenantSlug?.trim().toLowerCase() || null, code)).map((c) => ({ ...c, input: { ...c.input, password } }))

  let chosen: Candidate | undefined = all[0]
  if (all.length > 1) {
    const ok = []
    for (const candidate of all) if (await matchesPassword(candidate.input.account!.passwordHash, password)) ok.push(candidate)
    const usable = ok.filter((c) => c.input.account!.active)
    if (!usable.length) return rejectLogin(req, all.map((c) => c.input))
    if (usable.length > 1) {
      return {
        kind: 'choose',
        tenants: usable.map((c) => (c.tenant ? { slug: c.tenant.slug, name: c.tenant.name } : { slug: null, name: 'Equipo de BVA' })),
      }
    }
    chosen = usable[0]
  }

  // Una sola cuenta (o ninguna): el flujo de siempre, con su bloqueo y su bitácora.
  await loginWithPassword(req, res, chosen?.input ?? { kind: 'user', tenantId: null, identifier: email, password, account: null })
  return chosen!.kind === 'user' ? { kind: 'user', record: chosen!.record } : { kind: 'super_admin', record: chosen!.record }
}
