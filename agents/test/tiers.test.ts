import { test } from 'node:test'
import assert from 'node:assert/strict'
import { AGENTS, AGENT_TIERS, MODEL_TIERS, tierOf } from '../src/index.js'

test('cada agente del catálogo tiene su nivel de modelo, y no sobra ninguno', () => {
  const codes = AGENTS.map((a) => a.code).sort()
  assert.deepEqual(Object.keys(AGENT_TIERS).sort(), codes)
  for (const tier of Object.values(AGENT_TIERS)) assert.ok(MODEL_TIERS.includes(tier))
})

test('los agentes de cifras, impuestos y temas legales usan el nivel avanzado', () => {
  for (const code of ['analista', 'contable', 'facturas', 'cumplimiento', 'rrhh']) assert.equal(tierOf(code), 'advanced', code)
})

test('sin código o con uno desconocido se usa el nivel estándar', () => {
  assert.equal(tierOf(undefined), 'standard')
  assert.equal(tierOf(null), 'standard')
  assert.equal(tierOf('no-existe'), 'standard')
})
