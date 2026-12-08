import { test } from 'node:test'
import assert from 'node:assert/strict'

// Antes de cargar la configuración: un modelo distinto por nivel.
process.env.AGENTS_LLM_API_KEY = 'llave-de-prueba'
process.env.AGENTS_LLM_MODEL = 'modelo-estandar'
process.env.AGENTS_LLM_MODEL_LIGHT = 'modelo-ligero'
process.env.AGENTS_LLM_MODEL_ADVANCED = 'modelo-avanzado'

const { modelFor, getLlmClient } = await import('../src/services/agentService.js')

test('cada agente usa el modelo de su nivel', () => {
  assert.equal(modelFor('citas'), 'modelo-ligero')
  assert.equal(modelFor('atencion'), 'modelo-estandar')
  assert.equal(modelFor('contable'), 'modelo-avanzado')
  assert.equal(modelFor('facturas'), 'modelo-avanzado')
  assert.equal(modelFor(), 'modelo-estandar', 'sin código (bot de WhatsApp): estándar')
})

test('los agentes del mismo nivel comparten cliente y los de otro nivel no', () => {
  assert.equal(getLlmClient('contable'), getLlmClient('rrhh'))
  assert.notEqual(getLlmClient('contable'), getLlmClient('citas'))
  assert.notEqual(getLlmClient('atencion'), getLlmClient('citas'))
})
