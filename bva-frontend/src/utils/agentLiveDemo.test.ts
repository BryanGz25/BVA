import { describe, expect, it } from 'vitest'
import { DEMO_AGENTS, agentOfScenario, type DemoScenarioId } from '../config/agentDemo'
import { DEMO_SAMPLES } from '../content/agentDemoSamples'
import { agentLiveDemo as text } from '../content/es'
import { describeDemo, noticeFor, stepLabels, type DemoBlock } from './agentLiveDemo'

const ids = Object.keys(DEMO_SAMPLES) as DemoScenarioId[]
const blocksOf = (id: DemoScenarioId) => describeDemo(agentOfScenario(id)!.id, DEMO_SAMPLES[id].output, { request: text.scenarios[id].request })
const kinds = (blocks: DemoBlock[]) => blocks.map((b) => b.kind)

describe('casos de la demostración', () => {
  it('cada caso pertenece a un agente, tiene textos y un resultado de ejemplo', () => {
    const scenarios = DEMO_AGENTS.flatMap((agent) => agent.scenarios)
    expect(new Set(scenarios).size).toBe(scenarios.length)
    expect(DEMO_AGENTS).toHaveLength(10)
    expect([...scenarios].sort()).toEqual([...ids].sort())
    for (const agent of DEMO_AGENTS) expect(text.agents[agent.id].name).toBeTruthy()
    for (const id of ids) expect(text.scenarios[id].request.length).toBeGreaterThan(20)
  })

  it('no incluye los agentes que se dejaron fuera de la demostración', () => {
    const excluded = ['citas', 'redes', 'multimedia', 'rag', 'cobros', 'inventario']
    expect(DEMO_AGENTS.map((agent) => agent.id as string).filter((id) => excluded.includes(id))).toEqual([])
  })

  it('el resultado de ejemplo de cada caso se dibuja con bloques y cada herramienta tiene su texto', () => {
    for (const id of ids) {
      expect(blocksOf(id).length, id).toBeGreaterThan(1)
      for (const tool of DEMO_SAMPLES[id].tools) if (tool !== 'entregar_resultado') expect(text.tools[tool], `${id}: ${tool}`).toBeTruthy()
    }
  })

  it('el estado de cada ejemplo coincide con lo que el agente decide', () => {
    expect(DEMO_SAMPLES['atencion-queja'].result).toBe('revisar')
    expect(DEMO_SAMPLES['facturas-correcta'].result).toBe('ok')
    expect(DEMO_SAMPLES['facturas-error'].result).toBe('revisar')
    expect(DEMO_SAMPLES['rrhh-aguinaldo'].result).toBe('revisar')
    for (const id of ids) if (DEMO_SAMPLES[id].result === 'revisar') expect(DEMO_SAMPLES[id].reviewReason, id).toBeTruthy()
  })
})

describe('resultado de cada agente', () => {
  it('atención: muestra la conversación, la intención y el prospecto registrado', () => {
    const blocks = blocksOf('atencion-precio')
    expect(kinds(blocks)).toEqual(['bubbles', 'chips', 'notice'])
    expect(blocks[0]).toMatchObject({ bubbles: [{ from: 'cliente' }, { from: 'empresa' }] })
    expect(kinds(blocksOf('atencion-queja'))).toContain('notice')
  })

  it('facturas: revisa en código que los montos cuadren', () => {
    const fits = blocksOf('facturas-correcta').find((b) => b.kind === 'notice')
    const differs = blocksOf('facturas-error').find((b) => b.kind === 'notice')
    expect(fits).toMatchObject({ tone: 'good' })
    expect(differs).toMatchObject({ tone: 'warn' })
    expect(differs && 'text' in differs && differs.text).toContain('₡101 700')
    expect(differs && 'text' in differs && differs.text).toContain('₡103 700')
  })

  it('contable y analista: cifras en colones', () => {
    const kpis = blocksOf('contable-cierre').find((b) => b.kind === 'kpis')
    expect(kpis).toMatchObject({ items: [{ value: '₡3 150 000' }, { value: '₡362 389,38' }, { value: '210' }] })
    const metrics = blocksOf('analista-mes').find((b) => b.kind === 'kpis')
    expect(metrics && 'items' in metrics && metrics.items[0]?.value).toBe('₡3 150 000')
  })

  it('logística: cada ruta con sus paradas en hora de Costa Rica', () => {
    const routes = blocksOf('logistica-rutas').find((b) => b.kind === 'cards')
    expect(routes && 'cards' in routes && routes.cards).toHaveLength(3)
    expect(routes && 'cards' in routes && routes.cards[0]).toMatchObject({ title: 'Ruta 1 · camión C-111111', ordered: true })
    expect(routes && 'cards' in routes && routes.cards[0]?.lines[0]).toBe('08:00 · Supermercado Fresh, Escazú (Escazú)')
  })

  it('reservas: barras de ocupación entre 0 y 100', () => {
    const bars = blocksOf('reservas-ocupacion').find((b) => b.kind === 'bars')
    expect(bars && 'bars' in bars && bars.bars.map((bar) => bar.value)).toEqual([93.5, 77.4, 54.8, 29])
  })

  it('ventas y seguimiento: prioridad y riesgo con su color', () => {
    const lead = blocksOf('ventas-seguimiento').find((b) => b.kind === 'cards')
    expect(lead && 'cards' in lead && lead.cards[0]).toMatchObject({ badge: { tone: 'bad' }, quote: expect.stringContaining('Marta') })
    const client = blocksOf('seguimiento-clientes').find((b) => b.kind === 'cards')
    expect(client && 'cards' in client && client.cards[0]).toMatchObject({ title: 'Taller Hermanos Rojas', badge: { text: 'Alto', tone: 'bad' } })
  })

  it('no se rompe con una salida rara de la IA en vivo', () => {
    expect(describeDemo('logistica', { rutas: 'no es una lista', alertas: 5 }, { request: '' })).toEqual([])
    expect(describeDemo('facturas', null, { request: '' })).toEqual([])
    expect(describeDemo('desconocido', { a: 1 }, { request: '' })).toEqual([])
    expect(describeDemo('reservas', { propiedades: [{ nombre: 'Cabaña', ocupacion: 'x' }, 7, null] }, { request: '' })).toMatchObject([{ kind: 'bars', bars: [{ label: 'Cabaña', value: 0 }] }])
  })
})

describe('pasos y avisos', () => {
  it('los pasos van de la solicitud a la entrega, sin repetir herramientas', () => {
    expect(stepLabels(['resumen_ventas', 'resumen_ventas', 'entregar_resultado'])).toEqual([
      text.steps.read,
      text.tools['resumen_ventas'],
      text.steps.verify,
      text.steps.deliver,
    ])
  })

  it('cada falla de la IA en vivo tiene su aviso', () => {
    expect(noticeFor({ code: 'demo_busy', status: 503 })).toBe('busy')
    expect(noticeFor({ code: 'demo_daily_cap', status: 503 })).toBe('limit')
    expect(noticeFor({ status: 429 })).toBe('limit')
    expect(noticeFor({ code: 'demo_off', status: 503 })).toBe('off')
    expect(noticeFor(new Error('Failed to fetch'))).toBe('failed')
    expect(noticeFor(null)).toBe('failed')
  })
})
