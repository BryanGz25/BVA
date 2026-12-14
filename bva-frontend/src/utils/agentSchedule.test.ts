import { describe, expect, it } from 'vitest'
import { clockTime, describeSlot } from './agentSchedule'

describe('horario de los agentes en palabras', () => {
  it('dice la hora como se lee en Costa Rica', () => {
    expect(clockTime(7, 0)).toBe('7:00 a. m.')
    expect(clockTime(17, 30)).toBe('5:30 p. m.')
    expect(clockTime(12, 5)).toBe('12:05 p. m.')
    expect(clockTime(0, 0)).toBe('12:00 a. m.')
  })

  it('describe cada tipo de turno', () => {
    expect(describeSlot({ hour: 17, minute: 0 })).toBe('Todos los días a las 5:00 p. m.')
    expect(describeSlot({ hour: 7, minute: 0, weekdays: [1, 2, 3, 4, 5, 6] })).toBe('De lunes a sábado a las 7:00 a. m.')
    expect(describeSlot({ hour: 8, minute: 30, weekdays: [1] })).toBe('Los lunes a las 8:30 a. m.')
    expect(describeSlot({ hour: 9, minute: 0, weekdays: [2, 5] })).toBe('Los martes y viernes a las 9:00 a. m.')
    expect(describeSlot({ hour: 8, minute: 0, monthDay: 1 })).toBe('El día 1 de cada mes a las 8:00 a. m.')
  })
})
