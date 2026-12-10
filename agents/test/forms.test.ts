import { test } from 'node:test'
import assert from 'node:assert/strict'
import { AGENTS, AGENT_FORMS, formOf, type FormField } from '../src/index.js'
import { clock } from './fixtures.js'

/** Lo que haría el panel con los valores iniciales: fechas resueltas, textos obligatorios llenos. */
function bodyFrom(fields: readonly FormField[]): Record<string, unknown> {
  const body: Record<string, unknown> = {}
  for (const field of fields) {
    let value: unknown = field.default
    if (field.kind === 'date') value = value === 'monthStart' ? '2026-11-01' : value === 'tomorrow' ? '2026-11-25' : value ? '2026-11-24' : undefined
    if (value === undefined && field.required) value = 'Texto de prueba suficientemente largo para la validación'
    if (value === undefined) continue
    const [head, tail] = field.name.split('.')
    if (tail) body[head] = { ...(body[head] as object | undefined), [tail]: value }
    else body[head] = value
  }
  return body
}

test('cada agente tiene formulario y sus valores iniciales pasan la validación de la entrada', () => {
  assert.deepEqual(Object.keys(AGENT_FORMS).sort(), AGENTS.map((a) => a.code).sort())
  for (const agent of AGENTS) {
    const fields = formOf(agent.code)
    assert.ok(fields.length > 0, agent.code)
    assert.doesNotThrow(() => agent.parseInput(bodyFrom(fields), clock), agent.code)
    for (const field of fields) {
      if (field.kind === 'select' || field.kind === 'multiselect') assert.ok(field.options?.length, `${agent.code}.${field.name} sin opciones`)
    }
  }
})

test('las opciones de los formularios son las que acepta cada agente', () => {
  for (const agent of AGENTS) {
    for (const field of formOf(agent.code).filter((f) => f.options)) {
      for (const option of field.options!) {
        const body = bodyFrom(formOf(agent.code))
        body[field.name] = field.kind === 'multiselect' ? [option.value] : option.value
        assert.doesNotThrow(() => agent.parseInput(body, clock), `${agent.code}.${field.name}=${option.value}`)
      }
    }
  }
})
