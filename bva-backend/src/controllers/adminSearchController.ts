import type { Request, Response } from 'express'
import { Op } from 'sequelize'
import { ClientRequest, SubscriptionPayment, Tenant, User } from '../models/index.js'
import { validatedQuery } from '../middlewares/validateRequest.js'
import { escapeLike } from '../utils/sanitize.js'
import { tenantNames } from '../utils/names.js'
import { bvaRequestsWhere } from './adminRequestController.js'
import type { searchSchema } from '../validators/adminTools.js'

const LIMIT = 6

/**
 * GET /api/admin/search?q= — busca a la vez empresas, personas, pagos (por comprobante) y
 * solicitudes hechas a BVA. Devuelve pocos resultados de cada tipo, para saltar directo.
 */
export async function search(_req: Request, res: Response): Promise<void> {
  const { q } = validatedQuery<typeof searchSchema>(res)
  const like = { [Op.like]: `%${escapeLike(q)}%` }
  const [tenants, users, payments, requests] = await Promise.all([
    Tenant.findAll({ where: { [Op.or]: [{ name: like }, { slug: like }] }, attributes: ['id', 'name', 'slug', 'status'], limit: LIMIT, order: [['name', 'ASC']] }),
    User.findAll({ where: { [Op.or]: [{ fullName: like }, { email: like }] }, attributes: ['id', 'tenantId', 'fullName', 'email', 'role'], limit: LIMIT, order: [['fullName', 'ASC']] }),
    SubscriptionPayment.findAll({ where: { reference: like }, attributes: ['id', 'tenantId', 'amount', 'currency', 'status', 'paidOn', 'reference'], limit: LIMIT, order: [['id', 'DESC']] }),
    ClientRequest.findAll({
      where: { ...(await bvaRequestsWhere()), [Op.or]: [{ name: like }, { email: like }] },
      attributes: ['id', 'name', 'email', 'status', 'createdAt'],
      limit: LIMIT,
      order: [['id', 'DESC']],
    }),
  ])
  const names = await tenantNames([...users.map((u) => u.tenantId), ...payments.map((p) => p.tenantId)])
  res.json({
    tenants: tenants.map((t) => ({ id: String(t.id), name: t.name, slug: t.slug, status: t.status })),
    users: users.map((u) => ({ id: String(u.id), tenantId: String(u.tenantId), tenant: names.get(String(u.tenantId)) ?? '', name: u.fullName, email: u.email, role: u.role })),
    payments: payments.map((p) => ({ id: String(p.id), tenantId: String(p.tenantId), tenant: names.get(String(p.tenantId)) ?? '', amount: p.amount, currency: p.currency, status: p.status, paidOn: p.paidOn, reference: p.reference })),
    requests: requests.map((r) => ({ id: String(r.id), name: r.name, email: r.email, status: r.status, createdAt: r.createdAt })),
  })
}
