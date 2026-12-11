import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// El flujo de n8n que recibe los avisos de la API: cada evento que la API manda tiene su rama.
const workflow = JSON.parse(readFileSync(new URL('../../n8n/workflows/bva-eventos-recibir-avisos.json', import.meta.url), 'utf8'))
type WorkflowNode = { name: string; id: string; type: string; parameters: Record<string, any> }
const nodes = workflow.nodes as WorkflowNode[]
const node = (name: string) => nodes.find((n) => n.name === name)!
const next = (name: string) => (workflow.connections[name]?.main as Array<Array<{ node: string }>> | undefined) ?? []

test('flujo de eventos: JSON válido, conexiones existentes y una rama por cada salida del reparto', () => {
  assert.equal(new Set(nodes.map((n) => n.name)).size, nodes.length)
  assert.equal(new Set(nodes.map((n) => n.id)).size, nodes.length)
  for (const [source, connection] of Object.entries(workflow.connections)) {
    assert.ok(nodes.some((n) => n.name === source), source)
    for (const output of (connection as { main: Array<Array<{ node: string }>> }).main) {
      for (const target of output) assert.ok(nodes.some((n) => n.name === target.node), target.node)
    }
  }
  const rules = node('Repartir por evento').parameters.rules.values as Array<{ conditions: { conditions: Array<{ rightValue: string }> } }>
  assert.equal(next('Repartir por evento').length, rules.length)
})

test('flujo de eventos: el mensaje del cliente avisa al equipo y la respuesta de BVA avisa a la persona', () => {
  const rules = node('Repartir por evento').parameters.rules.values as Array<{ conditions: { conditions: Array<{ rightValue: string }> } }>
  const events = rules.map((r) => r.conditions.conditions[0]!.rightValue)
  const branch = (event: string) => next('Repartir por evento')[events.indexOf(event)]![0]!.node

  const team = next(branch('request.message'))[0]![0]!.node
  assert.equal(node(team).type, 'n8n-nodes-base.emailSend')
  assert.match(node(team).parameters.toEmail, /BVA_TEAM_EMAIL/)

  const client = next(branch('request.reply'))[0]![0]!.node
  assert.equal(node(client).type, 'n8n-nodes-base.emailSend')
  assert.match(node(client).parameters.toEmail, /\$json\.correo/)
  // Por privacidad, ningún correo copia el texto de la conversación.
  for (const name of [team, client]) assert.doesNotMatch(JSON.stringify(node(name).parameters), /data\.message/)
  assert.doesNotMatch(JSON.stringify(node(branch('request.reply')).parameters), /data\.message/)
})
