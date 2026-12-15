import { test } from 'node:test'
import assert from 'node:assert/strict'
import { catalogScore, catalogTerms, findAgent, rankCatalog, runAgent, type AgentDataPort } from '../src/index.js'
import { call, ctx, final, reply, scriptedLlm } from './fixtures.js'

test('catalogTerms: palabras útiles, sin signos ni palabras vacías, sin repetir y máximo 6', () => {
  assert.deepEqual(catalogTerms('¿Cuánto cuesta una limpieza dental?'), ['limpieza', 'dental'])
  assert.deepEqual(catalogTerms('precio'), [])
  assert.deepEqual(catalogTerms('%_%'), [])
  assert.deepEqual(catalogTerms('Limpieza limpiéza LIMPIEZA'), ['Limpieza'])
  assert.deepEqual(catalogTerms('10 kg'), ['10'])
  assert.equal(catalogTerms('uno dos tres cuatro cinco seis siete ocho nueve').length, 6)
  assert.deepEqual(catalogTerms(null), [])
})

test('rankCatalog: ordena por coincidencias en nombre y descripción, sin tildes', () => {
  const items = [
    { name: 'Consulta general', description: null },
    { name: 'Blanqueamiento dental', description: null },
    { name: 'Limpieza dental', description: 'Incluye pulido' },
  ]
  assert.deepEqual(rankCatalog(items, ['limpiéza', 'dental']).map((i) => i.name), ['Limpieza dental', 'Blanqueamiento dental'])
  assert.equal(catalogScore(items[2]!, ['pulido', 'dental']), 2)
})

test('rag: con catálogo vacío entrega sin información y no puede citar fuentes', async () => {
  const rag = findAgent('rag')!
  const empty: AgentDataPort = { ...ctx.data, searchCatalog: async () => [] }
  const invented = { respuesta: 'Cuesta 25 000', fuentes: ['Limpieza dental'], sinInformacion: false }
  const honest = { respuesta: 'Todavía no tenemos esa información; una persona le confirma.', fuentes: [], sinInformacion: true }
  const { llm, requests } = scriptedLlm([reply([call('buscar_catalogo', { consulta: 'limpieza' })]), final(invented), final(honest)])
  const outcome = await runAgent(rag, rag.parseInput({ pregunta: '¿Cuánto cuesta una limpieza?' }), { ...ctx, data: empty }, llm)
  // La IA vio el aviso de catálogo vacío y la fuente inventada se rechazó.
  assert.match(String(requests[1]!.messages.at(-1)?.content), /catalogoVacio\\?":true/)
  assert.match(String(requests[2]!.messages.at(-1)?.content), /no salieron del catálogo/)
  assert.equal(outcome.output?.sinInformacion, true)
})
