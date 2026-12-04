/** Reglas de negocio de la agenda que consultan la base: servicio activo, horario y choques. */
import { Op, type Transaction } from 'sequelize'
import { Appointment, Service, Staff } from '../models/serviceModule.js'
import { HttpError } from '../utils/httpError.js'
import { findOwned } from './ownedRecords.js'

/** Estados que no ocupan la agenda del profesional. */
export const FREE_STATUSES = ['cancelled', 'no_show']

/** Servicio de la empresa que se puede agendar. */
export async function bookableService(tenantId: string, id: string, transaction: Transaction): Promise<Service> {
  const service = await findOwned(Service, tenantId, id, 'Servicio', { transaction })
  if (!service.isActive) throw new HttpError(400, 'Ese servicio no está activo')
  return service
}

/** Sin fin indicado, la cita dura lo del servicio (o lo que ya duraba al reprogramar). */
export const endOf = (startsAt: Date, endsAt: Date | null | undefined, durationMin: number): Date =>
  endsAt ?? new Date(startsAt.getTime() + durationMin * 60_000)

/**
 * Sin choques: el mismo profesional no puede tener dos citas que se traslapen. Se bloquea la fila
 * del profesional dentro de la transacción para que dos reservas simultáneas no pasen a la vez.
 */
export async function assertStaffFree(
  tenantId: string, staffId: string | number | null | undefined, startsAt: Date, endsAt: Date, excludeId: string | number | null, transaction: Transaction,
): Promise<void> {
  if (!staffId) return
  await Staff.findOne({ where: { id: staffId, tenantId }, lock: transaction.LOCK.UPDATE, transaction })
  const clash = await Appointment.findOne({
    where: {
      tenantId,
      staffId,
      status: { [Op.notIn]: FREE_STATUSES },
      startsAt: { [Op.lt]: endsAt },
      endsAt: { [Op.gt]: startsAt },
      ...(excludeId ? { id: { [Op.ne]: excludeId } } : {}),
    },
    // Lectura con bloqueo: en MySQL ve también lo que otra transacción acaba de confirmar.
    lock: transaction.LOCK.UPDATE,
    transaction,
  })
  if (clash) throw new HttpError(409, 'El profesional ya tiene una cita en ese horario')
}
