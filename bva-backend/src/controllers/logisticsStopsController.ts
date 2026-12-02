import type { Request, Response } from 'express'
import { DispatchStop, STOP_STATUSES } from '../models/logistics.js'
import { Order } from '../models/commerce.js'
import { scopedDispatch, leadScope } from './crmScope.js'
import { auditedWrite, entry, optionalRefId, personal, refId, tenantActor } from '../utils/tenantData.js'
import { bodyOf, oneOf, optionalText } from '../utils/validate.js'
import { HttpError } from '../utils/httpError.js'

export async function listStops(req: Request, res: Response) {
  const actor = tenantActor(req)
  const dispatch = await scopedDispatch(actor, req.params.id)
  const rows = await DispatchStop.findAll({ where: { tenantId: actor.tenantId, dispatchId: dispatch.id }, order: [['position', 'ASC'], ['id', 'ASC']] })
  res.json({ items: rows.map((row) => ({ id: row.id, orderId: row.orderId, address: personal(actor, row.address), position: row.position, status: row.status })) })
}

/** El bloqueo del despacho serializa altas, reordenamientos y estados de su ruta. */
export async function writeStops(req: Request, res: Response) {
  const actor = tenantActor(req)
  const body = bodyOf(req)
  const result = await auditedWrite(req, async (transaction) => {
    const dispatch = await scopedDispatch(actor, req.params.id, { transaction, lock: transaction.LOCK.UPDATE })
    if (['delivered', 'cancelled'].includes(dispatch.status)) throw new HttpError(409, 'El despacho ya está cerrado')
    const where = { tenantId: actor.tenantId, dispatchId: dispatch.id }
    const rows = await DispatchStop.findAll({ where, order: [['position', 'ASC'], ['id', 'ASC']], transaction })
    if (req.method === 'POST') {
      if (rows.length >= 200) throw new HttpError(400, 'La ruta admite hasta 200 paradas')
      const orderId = optionalRefId(body.orderId, 'Pedido') ?? null
      const address = optionalText(body.address, 'Dirección', 255) ?? null
      if (!orderId && !address) throw new HttpError(400, 'Indique un pedido o una dirección')
      if (orderId && !await Order.findOne({ where: { ...leadScope(actor), id: orderId }, transaction })) throw new HttpError(404, 'Pedido: no encontrado')
      await DispatchStop.create({ ...where, orderId, address, position: rows.length + 1 }, { transaction })
    } else if (req.params.stopId) {
      const id = refId(req.params.stopId, 'Parada')
      const stop = rows.find((row) => String(row.id) === id)
      if (!stop) throw new HttpError(404, 'Parada: no encontrada')
      await stop.update({ status: oneOf(body.status, STOP_STATUSES, 'Estado') }, { transaction })
    } else {
      if (!Array.isArray(body.ids)) throw new HttpError(400, 'Indique todas las paradas en orden')
      const ids = body.ids.map((id) => refId(id, 'Parada'))
      if (ids.length !== rows.length || new Set(ids).size !== ids.length || rows.some((row) => !ids.includes(String(row.id)))) throw new HttpError(400, 'Incluya cada parada de esta ruta una sola vez')
      for (const row of rows) await row.update({ position: ids.indexOf(String(row.id)) + 1 }, { transaction })
    }
    return { result: { saved: true }, entry: entry(actor, 'logistics.dispatch.stops', 'dispatch', dispatch.id) }
  })
  res.status(req.method === 'POST' ? 201 : 200).json(result)
}
