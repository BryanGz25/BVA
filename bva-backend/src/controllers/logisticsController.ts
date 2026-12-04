import type { Request, Response } from 'express'
import { Op } from 'sequelize'
import { User } from '../models/User.js'
import { Order } from '../models/commerce.js'
import { Dispatch, Driver, Vehicle } from '../models/logistics.js'
import { dispatchScope, scopedDispatch, scopedCustomer } from '../services/crmScope.js'
import {
  assertOnlyStatus, checkDispatchAssignee, checkResources, nextDispatchStatus, setBusy, type DispatchStatus,
} from '../services/logistics.js'
import { findOwned } from '../services/ownedRecords.js'
import { csvLabel, sendCsv } from '../utils/csv.js'
import { HttpError } from '../utils/httpError.js'
import { auditedWrite, entry, paged, personal, rangeWhere, searchWhere, tenantActor, type TenantActor } from '../utils/tenantData.js'
import { defined, validated, validatedQuery } from '../middlewares/validateRequest.js'
import type {
  dispatchChangesSchema, dispatchListSchema, driverChangesSchema, newDispatchSchema, newDriverSchema, newVehicleSchema, vehicleChangesSchema,
} from '../validators/logistics.js'

const vehicleView = (v: Vehicle) => ({ id: v.id, plate: v.plate, name: v.name, capacityKg: v.capacityKg ?? null, status: v.status })
const driverView = (actor: TenantActor, d: Driver) => ({
  id: d.id,
  fullName: d.fullName,
  phone: personal(actor, d.phone ?? null),
  licenseExpiresAt: personal(actor, d.licenseExpiresAt ?? null),
  status: d.status,
})

type Row = Dispatch & { Vehicle?: Vehicle | null; Driver?: Driver | null }
const dispatchView = (actor: TenantActor, d: Row) => ({
  id: d.id,
  assignedTo: d.assignedTo ?? null,
  reference: d.reference,
  // La dirección de entrega es un dato personal del cliente: el visor ve solo la zona.
  destination: personal(actor, d.destination),
  zone: d.zone ?? null,
  scheduledFor: d.scheduledFor,
  windowEnd: d.windowEnd ?? null,
  weightKg: d.weightKg ?? null,
  status: d.status,
  customerId: d.customerId ?? null,
  orderId: d.orderId ?? null,
  vehicleId: d.vehicleId ?? null,
  vehicle: d.Vehicle?.plate ?? null,
  driverId: d.driverId ?? null,
  driver: d.Driver?.fullName ?? null,
  notes: personal(actor, d.notes ?? null),
})
const INCLUDE = [
  { model: Vehicle, attributes: ['id', 'plate'] },
  { model: Driver, attributes: ['id', 'fullName'] },
]

/** GET /api/logistics/vehicles */
export async function listVehicles(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const rows = await Vehicle.findAll({ where: { tenantId: actor.tenantId }, order: [['plate', 'ASC']], limit: 200 })
  res.json({ items: rows.map(vehicleView) })
}

/** POST /api/logistics/vehicles — solo owner o admin. */
export async function createVehicle(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const data = defined(validated<typeof newVehicleSchema>(res))
  const row = await auditedWrite(req, async (transaction) => {
    const created = await Vehicle.create({ ...data, plate: data.plate!, name: data.name!, tenantId: actor.tenantId }, { transaction })
    return { result: created, entry: entry(actor, 'logistics.vehicle.create', 'vehicle', created.id) }
  }, 'Ya hay un vehículo con esa placa')
  res.status(201).json({ vehicle: vehicleView(row) })
}

/** PATCH /api/logistics/vehicles/:id */
export async function updateVehicle(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const data = defined(validated<typeof vehicleChangesSchema>(res))
  assertOnlyStatus(actor, data)
  const row = await auditedWrite(req, async (transaction) => {
    const vehicle = await findOwned(Vehicle, actor.tenantId, req.params.id, 'Vehículo', { transaction })
    await vehicle.update(data, { transaction })
    return { result: vehicle, entry: entry(actor, 'logistics.vehicle.update', 'vehicle', vehicle.id, { fields: Object.keys(data) }) }
  }, 'Ya hay un vehículo con esa placa')
  res.json({ vehicle: vehicleView(row) })
}

/** GET /api/logistics/drivers */
export async function listDrivers(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const rows = await Driver.findAll({ where: { tenantId: actor.tenantId }, order: [['fullName', 'ASC']], limit: 200 })
  res.json({ items: rows.map((d) => driverView(actor, d)) })
}

/** POST /api/logistics/drivers — solo owner o admin. */
export async function createDriver(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const data = defined(validated<typeof newDriverSchema>(res))
  const row = await auditedWrite(req, async (transaction) => {
    const created = await Driver.create({ ...data, fullName: data.fullName!, tenantId: actor.tenantId }, { transaction })
    return { result: created, entry: entry(actor, 'logistics.driver.create', 'driver', created.id) }
  })
  res.status(201).json({ driver: driverView(actor, row) })
}

/** PATCH /api/logistics/drivers/:id */
export async function updateDriver(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const data = defined(validated<typeof driverChangesSchema>(res))
  assertOnlyStatus(actor, data)
  const row = await auditedWrite(req, async (transaction) => {
    const driver = await findOwned(Driver, actor.tenantId, req.params.id, 'Conductor', { transaction, lock: transaction.LOCK.UPDATE })
    await driver.update(data, { transaction })
    return { result: driver, entry: entry(actor, 'logistics.driver.update', 'driver', driver.id, { fields: Object.keys(data) }) }
  })
  res.json({ driver: driverView(actor, row) })
}

/** GET /api/logistics/dispatches?q=&status=&from=&to=&format=csv */
export async function listDispatches(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const p = validatedQuery<typeof dispatchListSchema>(res)
  const where = {
    ...dispatchScope(actor),
    ...(p.status ? { status: p.status } : {}),
    ...rangeWhere('scheduledFor', p.from, p.to),
    ...searchWhere(p.q, actor.seesPersonal ? ['reference', 'destination', 'zone'] : ['reference', 'zone']),
  }
  const { rows, count } = await Dispatch.findAndCountAll({ where, include: INCLUDE, order: [['scheduledFor', 'DESC']], limit: p.limit, offset: p.offset })
  const items = (rows as Row[]).map((d) => dispatchView(actor, d))
  if (p.csv) {
    return sendCsv(req, res, 'despachos', [
      { label: 'Referencia', value: (d) => d.reference },
      { label: 'Destino', value: (d) => d.destination },
      { label: 'Zona', value: (d) => d.zone },
      { label: 'Programado', value: (d) => d.scheduledFor },
      { label: 'Estado', value: (d) => csvLabel(d.status) },
      { label: 'Vehículo', value: (d) => d.vehicle },
      { label: 'Conductor', value: (d) => d.driver },
      { label: 'Peso (kg)', value: (d) => d.weightKg },
    ], items)
  }
  res.json(paged(items, count, p.page, p.limit))
}

const withResources = (actor: TenantActor, id: string | number) => Dispatch.findOne({ where: { id, tenantId: actor.tenantId }, include: INCLUDE })

/** POST /api/logistics/dispatches */
export async function createDispatch(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const { customerId, orderId, assignedTo: requestedAssignee, reference, destination, scheduledFor, ...extras } = validated<typeof newDispatchSchema>(res)
  const data = { ...defined(extras), reference, destination, scheduledFor }
  const created = await auditedWrite(req, async (transaction) => {
    if (customerId) await scopedCustomer(actor, customerId, { transaction })
    if (orderId && !await Order.findOne({ where: { ...dispatchScope(actor), id: orderId }, transaction })) throw new HttpError(404, 'Pedido: no encontrado')
    const assignedTo = actor.role === 'agent' ? actor.userId : requestedAssignee
    if (assignedTo) await checkDispatchAssignee(actor, String(assignedTo), transaction)
    await checkResources(actor, data.vehicleId, data.driverId, data.weightKg, transaction)
    const row = await Dispatch.create(
      {
        ...data, customerId, orderId, assignedTo,
        status: data.vehicleId && data.driverId ? 'assigned' : 'pending', tenantId: actor.tenantId,
      },
      { transaction },
    )
    return { result: row, entry: entry(actor, 'logistics.dispatch.create', 'dispatch', row.id, { reference: row.reference }) }
  }, 'Ya hay un despacho con esa referencia')
  res.status(201).json({ dispatch: dispatchView(actor, (await withResources(actor, created.id)) as Row) })
}

/**
 * PATCH /api/logistics/dispatches/:id — editar, asignar o cambiar estado. Al salir a ruta, el
 * vehículo y el conductor quedan ocupados; al cerrar el despacho se liberan (misma transacción).
 */
export async function updateDispatch(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const { status, assignedTo, ...values } = validated<typeof dispatchChangesSchema>(res)
  const data = defined(values)
  const updated = await auditedWrite(req, async (transaction) => {
    const row = await scopedDispatch(actor, req.params.id, { transaction, lock: transaction.LOCK.UPDATE })
    if (status === 'cancelled' && !actor.canManage) throw new HttpError(403, 'Solo el dueño o un administrador puede cancelar despachos')
    if (row.status === 'delivered' || row.status === 'cancelled') throw new HttpError(409, 'El despacho ya está cerrado')
    if (row.status === 'in_route' && (data.vehicleId !== undefined || data.driverId !== undefined)) {
      throw new HttpError(409, 'No se cambia el vehículo ni el conductor de un despacho en ruta')
    }
    const from = row.status as DispatchStatus
    const vehicleId = (data.vehicleId !== undefined ? data.vehicleId : row.vehicleId) ?? null
    const driverId = (data.driverId !== undefined ? data.driverId : row.driverId) ?? null
    const next = nextDispatchStatus(from, status, vehicleId, driverId)
    const departing = next === 'in_route' && from !== 'in_route'
    if (departing || data.vehicleId !== undefined || data.driverId !== undefined || data.weightKg !== undefined) {
      await checkResources(actor, vehicleId, driverId, data.weightKg ?? row.weightKg, transaction)
    }
    if (assignedTo !== undefined) {
      if (!actor.canManage) throw new HttpError(403, 'Solo un administrador puede reasignar despachos')
      if (assignedTo) await checkDispatchAssignee(actor, assignedTo, transaction)
    }
    await row.update({ ...data, ...(assignedTo !== undefined ? { assignedTo } : {}), status: next }, { transaction })
    if (departing) await setBusy(actor, vehicleId, driverId, true, transaction)
    if (from === 'in_route' && next !== 'in_route') await setBusy(actor, vehicleId, driverId, false, transaction)
    return { result: row, entry: entry(actor, 'logistics.dispatch.update', 'dispatch', row.id, { fields: Object.keys(data), from, to: next }) }
  }, 'Ya hay un despacho con esa referencia')
  res.json({ dispatch: dispatchView(actor, (await withResources(actor, updated.id)) as Row) })
}

async function removeResource(req: Request, res: Response, kind: 'vehicle' | 'driver') {
  const actor = tenantActor(req)
  const result = await auditedWrite(req, async (transaction) => {
    const row = kind === 'vehicle'
      ? await findOwned(Vehicle, actor.tenantId, req.params.id, 'Vehículo', { transaction, lock: transaction.LOCK.UPDATE })
      : await findOwned(Driver, actor.tenantId, req.params.id, 'Conductor', { transaction, lock: transaction.LOCK.UPDATE })
    const history = await Dispatch.count({ where: { tenantId: actor.tenantId, [kind === 'vehicle' ? 'vehicleId' : 'driverId']: row.id }, transaction })
    if (history) {
      if (row instanceof Vehicle) await row.update({ status: 'inactive' }, { transaction })
      else await row.update({ status: 'inactive' }, { transaction })
    }
    else await row.destroy({ transaction })
    return { result: { deactivated: Boolean(history), message: history ? 'Se desactivó para conservar el historial de despachos.' : 'Se eliminó el registro.' }, entry: entry(actor, `logistics.${kind}.${history ? 'deactivate' : 'delete'}`, kind, row.id) }
  })
  res.json(result)
}

export const deleteVehicle = (req: Request, res: Response) => removeResource(req, res, 'vehicle')
export const deleteDriver = (req: Request, res: Response) => removeResource(req, res, 'driver')

/** Opciones para asignar un despacho sin exponer el directorio completo del equipo. */
export async function listDispatchAssignees(req: Request, res: Response) {
  const actor = tenantActor(req)
  const rows = await User.findAll({ where: { tenantId: actor.tenantId, status: 'active', role: { [Op.in]: ['owner', 'admin', 'agent'] } }, attributes: ['id', 'fullName'], order: [['fullName', 'ASC']], limit: 200 })
  res.json({ items: rows.map((row) => ({ id: row.id, fullName: row.fullName })) })
}
