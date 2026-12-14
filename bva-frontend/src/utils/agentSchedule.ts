/** El horario de un agente en palabras («De lunes a sábado a las 7:00 a. m.»). Funciones puras. */
import type { ScheduleSlot } from '../services/agentWorkService'
import { agentSections } from '../content/es'

const text = agentSections.auto

/** 17:30 → «5:30 p. m.» */
export function clockTime(hour: number, minute: number): string {
  const suffix = hour < 12 ? 'a. m.' : 'p. m.'
  const h = hour % 12 === 0 ? 12 : hour % 12
  return `${h}:${String(minute).padStart(2, '0')} ${suffix}`
}

export function describeSlot(slot: ScheduleSlot): string {
  const time = clockTime(slot.hour, slot.minute)
  if (slot.monthDay !== undefined) return text.monthly(slot.monthDay, time)
  const days = slot.weekdays ?? []
  if (!days.length || days.length === 7) return text.everyDay(time)
  if (days.length === 6 && !days.includes(0)) return text.workdays(time)
  const names = days.map((d) => text.days[d] ?? '')
  const joined = names.length > 1 ? `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}` : names[0]!
  return text.weekly(joined, time)
}
