import type { Request, Response } from 'express'
import type { Transaction } from 'sequelize'
import { DispatchStop } from '../models/logistics.js'
import { Order } from '../models/commerce.js'
import { scopedDispatch, leadScope } from '../services/crmScope.js'
import { assertRoomForStop, stopPositions } from '../services/logistics.js'
import { auditedWrite, entry, personal, tenantActor, type TenantActor } from '../utils/tenantData.js'
import { HttpError } from '../utils/httpError.js'
import { validated } from '../middlewares/validateRequest.js'
import type { newStopSchema, stopOrderSchema, stopStatusSchema } from '../validators/logistics.js'

export async function listStops(req: Request, res: Response) {
  const actor = tenantActor(req)
  const dispatch = await scopedDispatch(actor, req.params.id)
  const rows = await DispatchStop.findAll({ where: { tenantId: actor.tenantId, dispatchId: dispatch.id }, order: [['position', 'ASC'], ['id', 'ASC']] })
  res.json({ items: rows.map((row) => ({ id: row.id, orderId: row.orderId, address: personal(actor, row.address), position: row.position, status: row.status })) })
}

type StopWork = (stops: DispatchStop[], where: { tenantId: string; dispatchId: string | number }, transaction: Transaction, actor: TenantActor) => Promise<void>

/** El bloqueo del despacho serializa altas, reordenamientos y estados de su ruta. */
async function onOpenRoute(req: Request, res: Response, status: number, work: StopWork) {
  const actor = tenantActor(req)
  const result = await auditedWrite(req, async (transaction) => {
    const dispatch = await scopedDispatch(actor, req.params.id, { transaction, lock: transaction.LOCK.UPDATE })
    if (['delivered', 'cancelled'].includes(dispatch.status)) throw new HttpError(409, 'El despacho ya está cerrado')
    const where = { tenantId: actor.tenantId, dispatchId: dispatch.id }
    const stops = await DispatchStop.findAll({ where, order: [['position', 'ASC'], ['id', 'ASC']], transaction })
    await work(stops, where, transaction, actor)
    return { result: { saved: true }, entry: entry(actor, 'logistics.dispatch.stops', 'dispatch', dispatch.id) }
  })
  res.status(status).json(result)
}

/** POST /api/logistics/dispatches/:id/stops { orderId?, address? } */
export const addStop = (req: Request, res: Response) => {
  const { orderId, address } = validated<typeof newStopSchema>(res)
  return onOpenRoute(req, res, 201, async (stops, where, transaction, actor) => {
    assertRoomForStop(stops)
    if (orderId && !await Order.findOne({ where: { ...leadScope(actor), id: orderId }, transaction })) throw new HttpError(404, 'Pedido: no encontrado')
    await DispatchStop.create({ ...where, orderId, address, position: stops.length + 1 }, { transaction })
  })
}

/** PATCH /api/logistics/dispatches/:id/stops/:stopId { status } */
export const setStopStatus = (req: Request, res: Response) => {
  const { status } = validated<typeof stopStatusSchema>(res)
  return onOpenRoute(req, res, 200, async (stops, _where, transaction) => {
    const stop = stops.find((row) => String(row.id) === req.params.stopId)
    if (!stop) throw new HttpError(404, 'Parada: no encontrada')
    await stop.update({ status }, { transaction })
  })
}

/** PATCH /api/logistics/dispatches/:id/stops/reorder { ids } */
export const reorderStops = (req: Request, res: Response) => {
  const { ids } = validated<typeof stopOrderSchema>(res)
  return onOpenRoute(req, res, 200, async (stops, _where, transaction) => {
    for (const { row, position } of stopPositions(stops, ids)) await row.update({ position }, { transaction })
  })
}
