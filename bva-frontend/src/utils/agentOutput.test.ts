import { describe, expect, it } from 'vitest'
import { describeOutput, humanize } from './agentOutput'

const labels = { keys: { recordatorios: 'Recordatorios', resumen: 'Resumen' }, yes: 'Sí', no: 'No', none: 'Ninguno' }

describe('resultado legible de un agente', () => {
  it('convierte textos, cifras, listas y listas de objetos en secciones', () => {
    const sections = describeOutput(
      {
        resumen: 'Dos cuentas',
        totalVencidoCRC: 234520,
        escalar: false,
        alertas: [],
        recordatorios: [{ cuentaId: '21', cliente: 'Ferretería Lara', tono: 'firme', mensaje: 'Su saldo es ₡150 000' }],
        prospectoId: null,
      },
      labels,
    )
    expect(sections.map((s) => [s.kind, s.label])).toEqual([
      ['text', 'Resumen'],
      ['value', 'Total vencido crc'],
      ['value', 'Escalar'],
      ['list', 'Alertas'],
      ['cards', 'Recordatorios'],
    ])
    expect(sections[1].text).toBe((234520).toLocaleString('es-CR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }))
    expect(sections[2].text).toBe('No')
    expect(sections[3].items).toEqual(['Ninguno'])
    const [card] = sections[4].cards
    expect(card.title).toBe('Ferretería Lara')
    expect(card.fields.find((f) => f.label === 'Mensaje')).toEqual({ label: 'Mensaje', text: 'Su saldo es ₡150 000', copy: true })
  })

  it('separa en palabras las claves sin etiqueta', () => {
    expect(humanize('siguientePaso')).toBe('Siguiente paso')
    expect(describeOutput(null, labels)).toEqual([])
  })
})
