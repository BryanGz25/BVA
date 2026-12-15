import { test } from 'node:test'
import assert from 'node:assert/strict'
import { attentionProblems } from '../src/catalog/atencion.js'
import type { RunMemory } from '../src/index.js'

/** Memoria de una ejecución con estos resultados de herramientas. */
const memory = (results: Record<string, unknown[]> = {}): RunMemory => ({
  input: {},
  now: new Date(),
  calls: [],
  results: <T>(tool: string) => (results[tool] ?? []) as T[],
})
const out = (extra: Record<string, unknown>) => ({ respuesta: 'Una persona le confirma el horario.', intencion: 'cita', escalar: false, motivoEscalamiento: null, prospectoId: null, ...extra })

test('cita: no se escala salvo queja, salud o pago', () => {
  assert.match(attentionProblems(out({ escalar: true, motivoEscalamiento: 'Pide una cita' }), memory(), { canRegister: false, agenda: false }).join(), /no se escala/)
  assert.deepEqual(attentionProblems(out({ escalar: true, motivoEscalamiento: 'Tiene dolor fuerte y pide cita urgente' }), memory(), { canRegister: false, agenda: false }), [])
  assert.deepEqual(attentionProblems(out({ escalar: true, motivoEscalamiento: 'Reclamo por un cobro' }), memory(), { canRegister: false, agenda: false }), [])
})

test('cita con CRM: registra el prospecto salvo que ya sea cliente; sin CRM no se pide', () => {
  assert.match(attentionProblems(out({}), memory(), { canRegister: true, agenda: false }).join(), /registrar_prospecto/)
  assert.deepEqual(attentionProblems(out({ prospectoId: '7' }), memory({ registrar_prospecto: [{ id: '7' }] }), { canRegister: true, agenda: false }), [])
  assert.deepEqual(attentionProblems(out({}), memory({ buscar_clientes: [[{ id: '3' }]] }), { canRegister: true, agenda: false }), [])
  assert.deepEqual(attentionProblems(out({}), memory(), { canRegister: false, agenda: false }), [])
})

test('cita: no la da por agendada ni confirmada (salvo una cita real del cliente)', () => {
  assert.match(attentionProblems(out({ respuesta: 'Listo, su cita quedó agendada para el viernes.' }), memory(), { canRegister: false, agenda: false }).join(), /agendada ni confirmada/)
  assert.deepEqual(attentionProblems(out({ respuesta: 'Su cita del viernes está confirmada.' }), memory({ citas_de_cliente: [[{ id: '1' }]] }), { canRegister: false, agenda: false }), [])
})

test('las quejas siguen escalando', () => {
  assert.match(attentionProblems(out({ intencion: 'queja' }), memory(), { canRegister: true, agenda: false }).join(), /quejas siempre se escalan/)
})
