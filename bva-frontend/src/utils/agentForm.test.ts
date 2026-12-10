import { describe, expect, it } from 'vitest'
import { buildBody, initialValues, missingRequired, resolveDate, toggleOption, type AgentFormField } from './agentForm'

const fields: AgentFormField[] = [
  { name: 'mensaje', label: 'Mensaje', kind: 'textarea', required: true },
  { name: 'canal', label: 'Canal', kind: 'select', default: 'web', options: [{ value: 'web', label: 'Web' }] },
  { name: 'contacto.nombre', label: 'Nombre', kind: 'text' },
  { name: 'cantidad', label: 'Cantidad', kind: 'number', default: 3 },
  { name: 'redes', label: 'Redes', kind: 'multiselect', default: ['facebook'] },
  { name: 'desde', label: 'Desde', kind: 'date', default: 'monthStart' },
]

describe('formulario de un agente', () => {
  it('resuelve las fechas en la hora de Costa Rica (a las 11 p. m. del 30 sigue siendo el 30)', () => {
    const now = new Date('2026-11-01T05:00:00Z') // 31 de octubre, 11 p. m. en Costa Rica
    expect(resolveDate('today', now)).toBe('2026-10-31')
    expect(resolveDate('tomorrow', now)).toBe('2026-11-01')
    expect(resolveDate('monthStart', now)).toBe('2026-10-01')
    expect(resolveDate(undefined, now)).toBe('')
  })

  it('arma la entrada: números, listas, objetos con punto y sin los vacíos', () => {
    const values = { ...initialValues(fields, new Date('2026-11-24T15:00:00Z')), mensaje: '  Hola  ', 'contacto.nombre': 'Laura' }
    expect(buildBody(fields, values)).toEqual({
      mensaje: 'Hola', canal: 'web', contacto: { nombre: 'Laura' }, cantidad: 3, redes: ['facebook'], desde: '2026-11-01',
    })
    expect(buildBody(fields, { ...values, 'contacto.nombre': '', redes: [] })).not.toHaveProperty('contacto')
  })

  it('avisa los obligatorios vacíos y marca o desmarca opciones', () => {
    expect(missingRequired(fields, initialValues(fields))).toEqual(['Mensaje'])
    expect(toggleOption(['a'], 'b')).toEqual(['a', 'b'])
    expect(toggleOption(['a', 'b'], 'a')).toEqual(['b'])
  })
})
