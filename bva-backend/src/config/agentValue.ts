/**
 * Supuestos del «valor de los agentes» (paso 6), en un solo lugar para ajustarlos.
 * Decididos por BVA el 15/12/2026. Cambiarlos cambia las cifras que ve cada empresa.
 */

/** Un abono cuenta para Cobros si se registra hasta 7 días después de un recordatorio del agente. */
export const ATTRIBUTION_DAYS = 7

/**
 * Minutos que le tomaría a una persona cada cosa que hizo el agente. Solo sirven para el «tiempo
 * ahorrado», que siempre se muestra como estimado (valores conservadores).
 */
export const MINUTES_PER_ACTION = Object.freeze({
  appointmentConfirmed: 2,
  appointmentBooked: 4,
  appointmentChanged: 3,
  leadCaptured: 3,
  paymentReminder: 2,
  supplierInvoice: 5,
  dispatchAssigned: 2,
  chatResolved: 3,
})

/**
 * Qué cifra de cada agente vale cuántos minutos (cifra → clave de MINUTES_PER_ACTION). Las conversaciones
 * suman solo si en ese chat y día el agente no hizo ya otra acción con minutos (`chatsResolvedAlone`).
 */
export const MINUTES_OF: Readonly<Record<string, Readonly<Record<string, keyof typeof MINUTES_PER_ACTION>>>> = Object.freeze({
  atencion: { booked: 'appointmentBooked', moved: 'appointmentChanged', cancelled: 'appointmentChanged', leadsCaptured: 'leadCaptured', chatsResolvedAlone: 'chatResolved' },
  rag: { leadsCaptured: 'leadCaptured', chatsResolvedAlone: 'chatResolved' },
  citas: { confirmed: 'appointmentConfirmed' },
  cobros: { reminders: 'paymentReminder' },
  facturas: { invoices: 'supplierInvoice' },
  logistica: { dispatches: 'dispatchAssigned' },
})

/** Sin uso de una licencia activa en estos días: cliente en riesgo (/admin). */
export const IDLE_LICENSE_DAYS = 30
