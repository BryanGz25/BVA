/**
 * Ingreso con solo correo y contraseña (sin identificador del negocio).
 * Un correo puede tener cuenta en varios negocios y también en el equipo de BVA: se buscan todas y
 * gana la única cuya contraseña coincide. Si coinciden varias, se pide elegir el negocio, y los
 * nombres solo se muestran después de validar la contraseña.
 */
import type { Request, Response } from 'express'
import { Op } from 'sequelize'
import { SecurityBlock } from '../models/security.js'
import { SuperAdmin, normalizeEmail } from '../models/SuperAdmin.js'
import { Tenant } from '../models/Tenant.js'
import { User } from '../models/User.js'
import { completeLogin, rejectLogin, verifyCredentials, type LoginInput } from '../utils/loginFlow.js'
import { matchesPassword } from '../utils/password.js'

/** Tope de cuentas por correo que se revisan en un ingreso (cada una cuesta un bcrypt). */
const MAX_CANDIDATES = 10

type Candidate =
  | { kind: 'user'; record: User; tenant: Tenant; input: LoginInput }
  | { kind: 'super_admin'; record: SuperAdmin; tenant: null; input: LoginInput }

export type LoginResult =
  /** Cliente: la sesión ya quedó abierta. */
  | { kind: 'user'; record: User }
  /** Equipo de BVA: la contraseña es correcta, pero NO hay sesión; falta el segundo factor (adminMfa). */
  | { kind: 'super_admin'; record: SuperAdmin }
  | { kind: 'choose'; tenants: { slug: string | null; name: string }[] }

/** Cuentas activas o no de ese correo, en negocios en prueba o activos (y la de BVA si existe). */
async function candidates(email: string, tenantSlug: string | null): Promise<Candidate[]> {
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
  { email: rawEmail, password, tenantSlug }: { email: string; password: string; tenantSlug: string | null },
): Promise<LoginResult> {
  const email = normalizeEmail(rawEmail)
  const all = (await candidates(email, tenantSlug?.trim().toLowerCase() || null)).map((c) => ({ ...c, input: { ...c.input, password } }))

  let chosen: Candidate | undefined = all[0]
  if (all.length > 1) {
    const ok = []
    for (const candidate of all) if (await matchesPassword(candidate.input.account!.passwordHash, password)) ok.push(candidate)
    // Una cuenta bloqueada por intentos no cuenta: si no, «elija el negocio» confirmaría la contraseña.
    const usable = []
    for (const c of ok) {
      if (c.input.account!.active && !(await SecurityBlock.isUserBlocked(c.kind, c.record.id))) usable.push(c)
    }
    if (!usable.length) return rejectLogin(req, all.map((c) => c.input))
    if (usable.length > 1) {
      return {
        kind: 'choose',
        tenants: usable.map((c) => (c.tenant ? { slug: c.tenant.slug, name: c.tenant.name } : { slug: null, name: 'Equipo de BVA' })),
      }
    }
    chosen = usable[0]
  }

  // Una sola cuenta (o ninguna): se valida con su bloqueo y su bitácora de siempre.
  const input = chosen?.input ?? { kind: 'user' as const, tenantId: null, identifier: email, password, account: null }
  const account = await verifyCredentials(req, input)
  if (chosen!.kind === 'super_admin') return { kind: 'super_admin', record: chosen!.record }
  await completeLogin(req, res, { kind: 'user', tenantId: input.tenantId, identifier: email, account })
  return { kind: 'user', record: chosen!.record }
}
