/** Esquemas de logística: vehículos, conductores, despachos y paradas de la ruta. */
import { partial, type FieldRule } from '../middlewares/validateRequest.js'
import { DISPATCH_STATUSES, DRIVER_STATUSES, STOP_STATUSES, VEHICLE_STATUSES } from '../models/logistics.js'
import { HttpError } from '../utils/httpError.js'
import { dayValue, optionalRefId, phoneValue, refId } from '../utils/tenantData.js'
import { dateValue, integer, oneOf, optionalText, text } from '../utils/validate.js'
import { listSchema } from './common.js'

const bad = (message: string) => new HttpError(400, message)
const empty = (value: unknown) => value === null || value === ''

/** POST /logistics/vehicles { plate, name, capacityKg?, status? } */
const vehicleFields = {
  plate: ((value) => {
    const plate = text(value, 'Placa', 12).toUpperCase()
    if (!/^[A-Z0-9-]+$/.test(plate)) throw bad('Placa: solo letras, números y guion')
    return plate
  }) satisfies FieldRule<string>,
  name: ((value) => text(value, 'Nombre', 80)) satisfies FieldRule<string>,
}
const vehicleExtras = {
  capacityKg: ((value) => (value === null ? null : integer(value, 'Capacidad (kg)', 1, 100_000))) satisfies FieldRule<number | null>,
  status: ((value) => oneOf(value, VEHICLE_STATUSES, 'Estado')) satisfies FieldRule<(typeof VEHICLE_STATUSES)[number]>,
}
export const newVehicleSchema = { ...vehicleFields, ...partial(vehicleExtras) }
/** PATCH /logistics/vehicles/:id — el colaborador solo puede mandar `status`. */
export const vehicleChangesSchema = partial({ ...vehicleFields, ...vehicleExtras })

/** POST /logistics/drivers { fullName, phone?, licenseExpiresAt?, status? } */
const driverName = { fullName: ((value) => text(value, 'Nombre', 150)) satisfies FieldRule<string> }
const driverExtras = {
  phone: ((value) => phoneValue(value) ?? null) satisfies FieldRule<string | null>,
  licenseExpiresAt: ((value) => (empty(value) ? null : dayValue(value, 'Vencimiento de licencia'))) satisfies FieldRule<string | null>,
  status: ((value) => oneOf(value, DRIVER_STATUSES, 'Estado')) satisfies FieldRule<(typeof DRIVER_STATUSES)[number]>,
}
export const newDriverSchema = { ...driverName, ...partial(driverExtras) }
export const driverChangesSchema = partial({ ...driverName, ...driverExtras })

/** POST /logistics/dispatches { reference, destination, scheduledFor, zone?, windowEnd?, weightKg?, notes?, vehicleId?, driverId?, customerId?, orderId?, assignedTo? } */
const dispatchRequired = {
  reference: ((value) => text(value, 'Referencia', 40)) satisfies FieldRule<string>,
  destination: ((value) => text(value, 'Destino', 255)) satisfies FieldRule<string>,
  scheduledFor: ((value) => dateValue(value, 'Fecha programada')) satisfies FieldRule<Date>,
}
const dispatchExtras = {
  zone: ((value) => optionalText(value, 'Zona', 80) ?? null) satisfies FieldRule<string | null>,
  windowEnd: ((value) => (empty(value) ? null : dateValue(value, 'Fin de la ventana'))) satisfies FieldRule<Date | null>,
  weightKg: ((value) => (value === null ? null : integer(value, 'Peso (kg)', 0, 100_000))) satisfies FieldRule<number | null>,
  notes: ((value) => optionalText(value, 'Notas', 1000) ?? null) satisfies FieldRule<string | null>,
  vehicleId: ((value) => optionalRefId(value, 'Vehículo') ?? null) satisfies FieldRule<string | null>,
  driverId: ((value) => optionalRefId(value, 'Conductor') ?? null) satisfies FieldRule<string | null>,
}
const assignedTo = ((value) => optionalRefId(value, 'Responsable') ?? null) satisfies FieldRule<string | null>
export const newDispatchSchema = {
  ...dispatchRequired,
  ...partial(dispatchExtras),
  customerId: ((value) => optionalRefId(value, 'Cliente') ?? null) satisfies FieldRule<string | null>,
  orderId: ((value) => optionalRefId(value, 'Pedido') ?? null) satisfies FieldRule<string | null>,
  assignedTo,
}
/** PATCH /logistics/dispatches/:id — editar, asignar o cambiar de estado. */
export const dispatchChangesSchema = partial({
  ...dispatchRequired,
  ...dispatchExtras,
  status: ((value) => oneOf(value, DISPATCH_STATUSES, 'Estado')) satisfies FieldRule<(typeof DISPATCH_STATUSES)[number]>,
  assignedTo,
})
export const dispatchListSchema = listSchema(DISPATCH_STATUSES)

/** Paradas de una ruta: hasta 200 por despacho. */
export const MAX_STOPS = 200

/** POST /logistics/dispatches/:id/stops { orderId? , address? } — al menos uno de los dos. */
export const newStopSchema = {
  orderId: ((value) => optionalRefId(value, 'Pedido') ?? null) satisfies FieldRule<string | null>,
  address: ((value) => optionalText(value, 'Dirección', 255) ?? null) satisfies FieldRule<string | null>,
}
export const newStopOptions = {
  check: ({ orderId, address }: { orderId: string | null; address: string | null }) => {
    if (!orderId && !address) throw bad('Indique un pedido o una dirección')
  },
}
/** PATCH /logistics/dispatches/:id/stops/:stopId { status } */
export const stopStatusSchema = {
  status: ((value) => oneOf(value, STOP_STATUSES, 'Estado')) satisfies FieldRule<(typeof STOP_STATUSES)[number]>,
}
/** PATCH /logistics/dispatches/:id/stops/reorder { ids } — cada parada una sola vez, en el nuevo orden. */
export const stopOrderSchema = {
  ids: ((value) => {
    if (!Array.isArray(value) || value.length > MAX_STOPS) throw bad('Indique todas las paradas en orden')
    const ids = value.map((id) => refId(id, 'Parada'))
    if (new Set(ids).size !== ids.length) throw bad('Incluya cada parada de esta ruta una sola vez')
    return ids
  }) satisfies FieldRule<string[]>,
}
