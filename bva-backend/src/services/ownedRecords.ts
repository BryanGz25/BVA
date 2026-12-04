import { Op, type Attributes, type FindOptions, type Model, type ModelStatic, type Transaction, type WhereOptions } from 'sequelize'
import { Customer } from '../models/crm.js'
import { HttpError } from '../utils/httpError.js'
import { refId, type TenantActor } from '../utils/tenantData.js'
import type { CustomerInput } from '../validators/common.js'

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
 * Cliente de una operación (cita, reserva, pedido, cobro), ya validado por `customerInput`: uno de
 * la empresa por id, o uno nuevo. Si ya existe uno con ese correo o teléfono, se reutiliza.
 */
export async function resolveCustomer(actor: TenantActor, input: CustomerInput, transaction: Transaction): Promise<Customer> {
  if ('id' in input) return findOwned(Customer, actor.tenantId, input.id, 'Cliente', { transaction })
  const contact = [...(input.email ? [{ email: input.email }] : []), ...(input.phone ? [{ phone: input.phone }] : [])]
  if (contact.length) {
    const existing = await Customer.findOne({ where: { tenantId: actor.tenantId, [Op.or]: contact }, transaction })
    if (existing) return existing
  }
  return Customer.create({ tenantId: actor.tenantId, createdBy: actor.userId, ...input, source: 'other' }, { transaction })
}
