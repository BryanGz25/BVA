/** Nombres legibles para las listas del super administrador: en pantalla un número no le dice nada a nadie. */
import type { Model } from 'sequelize'
import type { Id } from '../models/shared.js'
import { SuperAdmin } from '../models/SuperAdmin.js'
import { Tenant } from '../models/Tenant.js'
import { User } from '../models/User.js'

const present = (ids: (Id | null | undefined)[]): Id[] => [...new Set(ids.filter((id): id is Id => id != null))]

export async function tenantNames(ids: (Id | null | undefined)[]): Promise<Map<string, string>> {
  const wanted = present(ids)
  const rows = wanted.length ? await Tenant.findAll({ where: { id: wanted }, attributes: ['id', 'name'] }) : []
  return new Map(rows.map((row) => [String(row.id), row.name]))
}

/** Las filas tal como se responden, con `tenantName` (null si no son de ninguna empresa). */
export async function withTenantNames<T extends Model & { tenantId?: Id | null }>(rows: T[]) {
  const names = await tenantNames(rows.map((row) => row.tenantId))
  return rows.map((row) => ({ ...row.toJSON(), tenantName: names.get(String(row.tenantId)) ?? null }))
}

/** Correo de cada cuenta, de empresa o de super administrador. */
export async function accountEmails(kind: 'user' | 'super_admin', ids: Id[]): Promise<Map<string, string>> {
  const wanted = present(ids)
  if (!wanted.length) return new Map()
  const query = { where: { id: wanted }, attributes: ['id', 'email'] }
  const rows = kind === 'user' ? await User.findAll(query) : await SuperAdmin.findAll(query)
  return new Map(rows.map((row) => [String(row.id), row.email]))
}
