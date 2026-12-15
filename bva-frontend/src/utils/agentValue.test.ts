import { describe, expect, it } from 'vitest'
import { approximateNotes, comparison, hoursLabel, isLoss, metricPhrase, monthName, orderedMetrics, phrases, setupLines } from './agentValue'
import { agentValue } from '../content/es'

describe('valor de los agentes', () => {
  it('cifras en orden, sin ceros, con montos y «aproximado»', () => {
    const metrics = [
      { key: 'reminders', value: 5, approximate: true as const },
      { key: 'recovered', value: 180000, currency: 'CRC' },
      { key: 'payments', value: 0 },
    ]
    expect(orderedMetrics('cobros', metrics).map((m) => m.key)).toEqual(['recovered', 'reminders'])
    expect(phrases('cobros', metrics)).toEqual([`${new Intl.NumberFormat('es-CR', { style: 'currency', currency: 'CRC', maximumFractionDigits: 0 }).format(180000)} recuperados`, '5 recordatorios enviados (aproximado)'])
    expect(metricPhrase({ key: 'booked', value: 1 })).toBe('1 cita agendada')
    expect(metricPhrase({ key: 'desconocida', value: 3 })).toBeNull()
  })

  it('tiempo ahorrado como estimado legible', () => {
    expect(hoursLabel(0)).toBeNull()
    expect(hoursLabel(45)).toBe('~45 min')
    expect(hoursLabel(180)).toBe('~3 h')
    expect(hoursLabel(150)).toBe('~2,5 h')
  })

  it('compara la cifra principal de conteo con el mes anterior', () => {
    expect(comparison('atencion', [{ key: 'booked', value: 12 }], [{ key: 'booked', value: 9 }])).toBe('+3 citas agendadas frente al mes anterior')
    expect(comparison('atencion', [{ key: 'booked', value: 1 }], [{ key: 'booked', value: 2 }])).toBe('−1 cita agendada frente al mes anterior')
    expect(comparison('atencion', [{ key: 'booked', value: 2 }], [{ key: 'booked', value: 2 }])).toBe('Igual que el mes anterior')
    // El monto no se compara: cobros compara pagos.
    expect(comparison('cobros', [{ key: 'recovered', value: 9, currency: 'CRC' }, { key: 'payments', value: 2 }], [])).toBe('+2 pagos tras un recordatorio frente al mes anterior')
    expect(comparison('rrhh', [], [])).toBeNull()
  })

  it('qué falta para activar un agente sin actividad', () => {
    expect(setupLines(null)).toEqual([])
    const lines = setupLines({ missing: { data: ['commerce'], action: null }, catalog: true, hours: true, whatsapp: false, schedule: true })
    expect(lines).toHaveLength(4)
    expect(lines[0]).toContain('Comercio')
    expect(lines.join(' ')).toContain('horario de atención')
  })

  it('dice por qué es aproximada cada cifra, una vez por motivo', () => {
    expect(approximateNotes([{ key: 'booked', value: 3 }])).toEqual([])
    expect(approximateNotes([
      { key: 'wonValue', value: 1, currency: 'CRC', approximate: true },
      { key: 'leadsWon', value: 1, approximate: true },
      { key: 'chatsResolved', value: 4, approximate: true },
    ])).toEqual([agentValue.why.chats, agentValue.why.leads])
    expect(approximateNotes([{ key: 'recovered', value: 1, currency: 'CRC', approximate: true }, { key: 'reminders', value: 2, approximate: true }])).toEqual([agentValue.why.reminders])
  })

  it('margen: solo una licencia pagada en negativo es pérdida', () => {
    expect(isLoss({ revenue: '10000.00', margin: '-5.00' })).toBe(true)
    expect(isLoss({ revenue: '10000.00', margin: '9995.00' })).toBe(false)
    // Prueba o cortesía: sin ingreso ni margen, nunca en rojo.
    expect(isLoss({ revenue: null, margin: null })).toBe(false)
  })

  it('nombre del mes sin correrse por la zona horaria', () => {
    expect(monthName('2026-12')).toBe('diciembre de 2026')
  })
})
