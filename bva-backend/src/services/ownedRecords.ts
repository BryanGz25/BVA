import { Op, type Attributes, type FindOptions, type Model, type ModelStatic, type Transaction, type WhereOptions } from 'sequelize'
import { Customer } from '../models/crm.js'
import { HttpError } from '../utils/httpError.js'
import { optionalEmail, phoneValue, refId, type TenantActor } from '../utils/tenantData.js'
import { text, type Body } from '../utils/validate.js'

/**
 * Busca un registro por id DENTRO de la empresa. Si es de otra empresa responde 404 igual que si
 * no existiera: así nadie puede adivinar ids ajenos (IDOR).
 */
export async function findOwned<M extends Model>(
  model: ModelStatic<M>,
  tenantId: string,
  id: unknown,
  label: string,
  options: Omit<FindOptions<Attributes<M>>, 'where'> = {},
): Promise<M> {
  const where = { id: refId(id, label), tenantId } as unknown as WhereOptions<Attributes<M>>
  const row = await model.findOne({ ...options, where })
  if (!row) throw new HttpError(404, `${label}: no encontrado`)
  return row
}

/**
 * Cliente de una operación (cita, reserva, pedido, cobro): un `customerId` de la empresa o un
 * `customer` nuevo { fullName, email?, phone? }. Si ya existe uno con ese correo o teléfono, se reutiliza.
 */
export async function resolveCustomer(actor: TenantActor, body: Body, transaction: Transaction): Promise<Customer> {
  if (body.customerId !== undefined && body.customerId !== null && body.customerId !== '') {
    return findOwned(Customer, actor.tenantId, body.customerId, 'Cliente', { transaction })
  }
  const raw = body.customer
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new HttpError(400, 'Cliente: elija uno o escriba sus datos')
  const data = raw as Body
  const fullName = text(data.fullName, 'Nombre del cliente', 150)
  const email = optionalEmail(data.email) ?? null
  const phone = phoneValue(data.phone) ?? null
  const contact = [...(email ? [{ email }] : []), ...(phone ? [{ phone }] : [])]
  if (contact.length) {
    const existing = await Customer.findOne({ where: { tenantId: actor.tenantId, [Op.or]: contact }, transaction })
    if (existing) return existing
  }
  return Customer.create({ tenantId: actor.tenantId, createdBy: actor.userId, fullName, email, phone, source: 'other' }, { transaction })
}
