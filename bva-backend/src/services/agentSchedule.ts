/**
 * Trabajo automático de los agentes: cuándo trabaja solo cada uno (hora local de la empresa), con qué
 * entrada y qué hace después con el resultado. Funciones puras: el reloj está en `agentScheduler.ts`.
 */
import type { AgentActionKind } from '../models/agentWork.js'
import { addDays, offsetMinutes, todayIn } from '../utils/tenantData.js'

/** Turno del horario: a qué hora y qué días (0 = domingo) o qué día del mes. */
export type Slot = { hour: number; minute: number; weekdays?: readonly number[]; monthDay?: number }

export type AutoPlan = {
  slot: Slot
  /** Entrada del agente para el día local `today` (AAAA-MM-DD). */
  input: (today: string) => Record<string, unknown>
  /** Qué hace con un resultado listo. WhatsApp solo si la empresa encendió el envío automático. */
  then: AgentActionKind | null
}

const WORKDAYS = [1, 2, 3, 4, 5, 6]
const firstOfMonth = (day: string) => `${day.slice(0, 7)}-01`

/** Los agentes que trabajan solos. Atención y Preguntas frecuentes ya responden solos por WhatsApp. */
export const AUTO_PLANS: Readonly<Record<string, AutoPlan>> = Object.freeze({
  logistica: { slot: { hour: 6, minute: 0, weekdays: WORKDAYS }, input: (today) => ({ fecha: today }), then: 'assign_dispatches' },
  inventario: { slot: { hour: 7, minute: 0, weekdays: WORKDAYS }, input: () => ({ dias: 30, diasCobertura: 15 }), then: 'restock_file' },
  analista: {
    slot: { hour: 7, minute: 30, weekdays: [1] },
    input: (today) => ({ pregunta: '¿Cómo le fue a la empresa la semana pasada y dónde conviene poner la atención esta semana?', desde: addDays(today, -7), hasta: addDays(today, -1) }),
    then: 'report_file',
  },
  reservas: { slot: { hour: 8, minute: 0, weekdays: [1] }, input: (today) => ({ desde: today, hasta: addDays(today, 30) }), then: 'social_drafts' },
  cobros: { slot: { hour: 8, minute: 30, weekdays: [1] }, input: () => ({ diasPorVencer: 5, limite: 20 }), then: 'whatsapp' },
  contable: {
    slot: { hour: 8, minute: 0, monthDay: 1 },
    input: (today) => {
      const hasta = addDays(firstOfMonth(today), -1)
      return { desde: firstOfMonth(hasta), hasta, pregunta: 'Cierre del mes anterior: ingresos, IVA y alertas para el contador.' }
    },
    then: 'report_file',
  },
  // Lunes y jueves: prospectos con 3 días sin respuesta (antes de que se enfríen).
  ventas: { slot: { hour: 9, minute: 0, weekdays: [1, 4] }, input: () => ({ diasSinMovimiento: 3, limite: 10 }), then: 'whatsapp' },
  redes: {
    slot: { hour: 14, minute: 0, weekdays: [5] },
    input: () => ({ tema: 'Publicaciones de la próxima semana con los productos y servicios de la empresa', redes: ['facebook', 'instagram'], tono: 'cercano', cantidad: 3 }),
    then: 'social_drafts',
  },
  multimedia: {
    slot: { hour: 14, minute: 30, weekdays: [5] },
    input: () => ({ objetivo: 'Pieza de la semana para redes sociales con el producto o servicio estrella de la empresa', formato: 'publicacion', publico: 'Clientes actuales y nuevos' }),
    then: 'social_drafts',
  },
  citas: { slot: { hour: 17, minute: 0 }, input: (today) => ({ fecha: addDays(today, 1), canal: 'whatsapp' }), then: 'whatsapp' },
})

/** Un turno que se perdió (servidor caído) se recupera solo dentro de este margen; después espera al siguiente. */
export const CATCH_UP_MS = 3 * 3600_000

/** Día de la semana (0 = domingo) de una fecha AAAA-MM-DD. */
const weekday = (day: string) => new Date(`${day}T12:00:00Z`).getUTCDay()

const slotOnDay = (slot: Slot, day: string) =>
  slot.monthDay !== undefined ? Number(day.slice(8, 10)) === slot.monthDay : !slot.weekdays || slot.weekdays.includes(weekday(day))

/** El momento (UTC) del turno en un día local de la empresa. */
export function slotAt(slot: Slot, day: string, timezone: string): Date {
  const local = Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10)), slot.hour, slot.minute)
  return new Date(local - offsetMinutes(timezone, new Date(local)) * 60_000)
}

/** El turno de hoy que ya llegó (o null si hoy no toca o todavía no es la hora). */
export function dueSlot(slot: Slot, timezone: string, now: Date): Date | null {
  const today = todayIn(timezone, now)
  if (!slotOnDay(slot, today)) return null
  const at = slotAt(slot, today, timezone)
  return at <= now ? at : null
}

/** El próximo turno después de `now` (para mostrarlo en el panel). */
export function nextSlot(slot: Slot, timezone: string, now: Date): Date | null {
  const today = todayIn(timezone, now)
  for (let offset = 0; offset <= 62; offset++) {
    const day = addDays(today, offset)
    if (!slotOnDay(slot, day)) continue
    const at = slotAt(slot, day, timezone)
    if (at > now) return at
  }
  return null
}
