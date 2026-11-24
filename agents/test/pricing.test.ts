import { test } from 'node:test'
import assert from 'node:assert/strict'
import { AGENTS, LICENSE_PROPOSAL, USAGE_PROFILES, costUsd, estimateCosts } from '../src/index.js'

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

test('el máximo cuesta más que el típico y la IA nunca pasa del 15 % de la licencia', () => {
  for (const r of estimateCosts(445.2)) {
    assert.ok(r.baseTokens > 300, r.code)
    assert.ok(r.max.total > r.typical.total && r.max.crc > r.typical.crc, r.code)
    assert.ok(r.typical.hit > 0, `${r.code}: desde la segunda llamada hay caché`)
    if (r.license.monthlyCRC) assert.ok(r.license.aiShare < 0.15, `${r.code}: ${r.license.aiShare}`)
  }
})
