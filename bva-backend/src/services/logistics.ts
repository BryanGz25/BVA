/** Reglas de logística que dependen de la base de datos: recursos disponibles, responsables y estados. */
import { Op, type Transaction } from 'sequelize'
import { Dispatch, DispatchStop, Driver, Vehicle, type DISPATCH_STATUSES } from '../models/logistics.js'
import { User } from '../models/User.js'
import { HttpError } from '../utils/httpError.js'
import type { TenantActor } from '../utils/tenantData.js'
import { MAX_STOPS } from '../validators/logistics.js'
import { findOwned } from './ownedRecords.js'

export type DispatchStatus = (typeof DISPATCH_STATUSES)[number]

/** Cambios de estado permitidos de un despacho. */
const NEXT: Record<DispatchStatus, DispatchStatus[]> = {
  pending: ['assigned', 'cancelled'],
  assigned: ['pending', 'in_route', 'cancelled'],
  in_route: ['delivered', 'failed'],
  failed: ['pending', 'cancelled'],
  delivered: [],
  cancelled: [],
}

/**
 * Estado al que pasa un despacho. Sin estado pedido, uno pendiente con vehículo y conductor queda
 * asignado. Para asignarlo o sacarlo a ruta hacen falta los dos.
 */
export function nextDispatchStatus(from: DispatchStatus, requested: DispatchStatus | undefined, vehicleId: unknown, driverId: unknown): DispatchStatus {
  const next = requested ?? (from === 'pending' && vehicleId && driverId ? 'assigned' : from)
  if (next === from) return next
  if (!NEXT[from].includes(next)) throw new HttpError(409, 'Ese cambio de estado no está permitido')
  if ((next === 'assigned' || next === 'in_route') && (!vehicleId || !driverId)) throw new HttpError(400, 'Asigne vehículo y conductor')
  return next
}

/** Vehículo y conductor de la empresa, utilizables y con capacidad suficiente. */
export async function checkResources(
  actor: TenantActor, vehicleId: string | number | null | undefined, driverId: string | number | null | undefined,
  weightKg: number | null | undefined, transaction: Transaction,
) {
  if (vehicleId) {
    const vehicle = await findOwned(Vehicle, actor.tenantId, String(vehicleId), 'Vehículo', { transaction, lock: transaction.LOCK.UPDATE })
    if (vehicle.status === 'inactive' || vehicle.status === 'maintenance') throw new HttpError(409, 'Ese vehículo no está disponible')
    if (weightKg && vehicle.capacityKg && weightKg > vehicle.capacityKg) {
      throw new HttpError(409, `La carga supera la capacidad del vehículo (${vehicle.capacityKg} kg)`)
    }
  }
  if (driverId) {
    const driver = await findOwned(Driver, actor.tenantId, String(driverId), 'Conductor', { transaction, lock: transaction.LOCK.UPDATE })
    if (driver.status === 'inactive' || driver.status === 'off') throw new HttpError(409, 'Ese conductor no está disponible')
  }
}

/** Marca como ocupados o libres el camión y el conductor de un despacho. */
export async function setBusy(actor: TenantActor, vehicleId: string | number | null, driverId: string | number | null, busy: boolean, transaction: Transaction) {
  const inRoute = (key: 'vehicleId' | 'driverId', id: string | number) =>
    Dispatch.count({ where: { tenantId: actor.tenantId, [key]: id, status: 'in_route' }, transaction })
  if (vehicleId && (busy || !(await inRoute('vehicleId', vehicleId)))) {
    await Vehicle.update({ status: busy ? 'in_route' : 'available' }, { where: { id: vehicleId, tenantId: actor.tenantId, status: { [Op.ne]: 'inactive' } }, transaction })
  }
  if (driverId && (busy || !(await inRoute('driverId', driverId)))) {
    await Driver.update({ status: busy ? 'on_duty' : 'available' }, { where: { id: driverId, tenantId: actor.tenantId, status: { [Op.ne]: 'inactive' } }, transaction })
  }
}

/** Responsable de un despacho: usuario activo de la empresa con permiso de escritura. */
export async function checkDispatchAssignee(actor: TenantActor, id: string, transaction: Transaction) {
  const user = await findOwned(User, actor.tenantId, id, 'Responsable', { transaction })
  if (user.status !== 'active' || !['owner', 'admin', 'agent'].includes(user.role)) throw new HttpError(400, 'Elija un responsable activo con permiso de escritura')
}

/** El colaborador solo cambia el estado de camiones y conductores (matriz de permisos). */
export function assertOnlyStatus(actor: TenantActor, changes: Record<string, unknown>) {
  if (!actor.canManage && Object.keys(changes).some((key) => key !== 'status')) throw new HttpError(403, 'Solo puede cambiar el estado')
}

/** Una ruta admite hasta MAX_STOPS paradas. */
export function assertRoomForStop(stops: DispatchStop[]) {
  if (stops.length >= MAX_STOPS) throw new HttpError(400, `La ruta admite hasta ${MAX_STOPS} paradas`)
}

/** El nuevo orden debe nombrar exactamente las paradas de esta ruta. Devuelve la posición de cada una. */
export function stopPositions(stops: DispatchStop[], ids: string[]) {
  if (ids.length !== stops.length || stops.some((row) => !ids.includes(String(row.id)))) {
    throw new HttpError(400, 'Incluya cada parada de esta ruta una sola vez')
  }
  return stops.map((row) => ({ row, position: ids.indexOf(String(row.id)) + 1 }))
}
