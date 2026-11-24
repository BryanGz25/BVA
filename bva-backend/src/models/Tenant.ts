import { pool, type Db } from '../config/db.js'

/** Fila de la tabla tenants. */
export type TenantRow = {
  id: number | string
  slug: string
  name: string
  primary_color: string
  logo_url: string | null
  status: string
}

/** Tenants (cada pyme cliente). Consultas parametrizadas, igual que en User. */
export function createTenantModel(db: Db) {
  async function findActiveBySlug(slug: unknown): Promise<TenantRow | null> {
    const [rows] = (await db.execute(
      `SELECT id, slug, name, primary_color, logo_url, status FROM tenants
       WHERE slug = ? AND status IN ('trial', 'active') LIMIT 1`,
      [String(slug ?? '')],
    )) as [TenantRow[], unknown]
    return rows[0] ?? null
  }
  return Object.freeze({ findActiveBySlug })
}

export const Tenant = createTenantModel(pool)
export default Tenant
