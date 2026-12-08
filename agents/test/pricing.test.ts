import { test } from 'node:test'
import assert from 'node:assert/strict'
import { AGENTS, LICENSE_PROPOSAL, USAGE_PROFILES, costUsd, estimateCosts, hasPrice } from '../src/index.js'

test('cada agente tiene perfil de uso y propuesta de licencia', () => {
  for (const agent of AGENTS) {
    assert.ok(USAGE_PROFILES[agent.code], agent.code)
    assert.ok(LICENSE_PROPOSAL[agent.code], agent.code)
  }
})

test('el costo sigue la tarifa: 1 M de tokens de salida en pico = 1,20 USD', () => {
  assert.equal(costUsd({ miss: 0, hit: 0, output: 1_000_000 }), 1.2)
  assert.equal(costUsd({ miss: 1_000_000, hit: 0, output: 0 }, 'deepseek-flash', false), 0.15)
})

test('tarifas de Gemini, y un modelo sin tarifa se cobra como el más caro', () => {
  const million = { miss: 1_000_000, hit: 0, output: 0 }
  assert.equal(costUsd(million, 'gemini-3.5-flash-lite'), 0.3)
  assert.equal(costUsd({ miss: 0, hit: 0, output: 1_000_000 }, 'gemini-3.6-flash'), 7.5)
  assert.ok(hasPrice('gemini-3.6-flash'))
  assert.ok(!hasPrice('modelo-nuevo'))
  assert.equal(costUsd(million, 'modelo-nuevo'), costUsd(million, 'gemini-4-carbon'))
})

test('el costo puede estimarse con un modelo distinto por agente', () => {
  const lite = estimateCosts(500, () => 'gemini-3.5-flash-lite')
  const flash = estimateCosts(500, () => 'gemini-3.6-flash')
  for (let i = 0; i < lite.length; i++) assert.ok(flash[i].typical.usd > lite[i].typical.usd, lite[i].code)
})

test('el máximo cuesta más que el típico y la IA nunca pasa del 15 % de la licencia', () => {
  for (const r of estimateCosts(445.2)) {
    assert.ok(r.baseTokens > 300, r.code)
    assert.ok(r.max.total > r.typical.total && r.max.crc > r.typical.crc, r.code)
    assert.ok(r.typical.hit > 0, `${r.code}: desde la segunda llamada hay caché`)
    if (r.license.monthlyCRC) assert.ok(r.license.aiShare < 0.15, `${r.code}: ${r.license.aiShare}`)
  }
})
