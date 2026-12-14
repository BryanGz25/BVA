import { afterEach, describe, expect, it, vi } from 'vitest'
import { AgentDemoPage } from './agent-demo-page'
import { DEMO_SAMPLES } from '../content/agentDemoSamples'
import { agentLiveDemo as text } from '../content/es'
import { PATHS } from '../routing/paths'
import { click, render, routeTo, screen, waitFor } from '../test/render'

const json = (body: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status }))

async function show(fetchMock = vi.fn()) {
  vi.stubGlobal('fetch', fetchMock)
  await routeTo(PATHS.agentDemo)
  await render(AgentDemoPage)
  return fetchMock
}

/** Deja correr las pausas de la animación (la demo avanza paso a paso). */
const settle = () => vi.advanceTimersByTimeAsync(10_000)
const run = () => click(screen.getByRole('button', { name: new RegExp(`^(${text.stage.run}|${text.stage.retryLive})`) }))

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('demostración de agentes', () => {
  it('muestra los diez agentes y el caso del primero', async () => {
    await show()
    expect(screen.getAllByRole('button', { pressed: false }).length + screen.getAllByRole('button', { pressed: true }).length).toBeGreaterThanOrEqual(10)
    expect(screen.getByRole('button', { name: new RegExp(text.agents.atencion.name) })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText(text.scenarios['atencion-precio'].request)).toBeInTheDocument()
    expect(screen.getByText('Clínica Dental Sonrisa')).toBeInTheDocument()
  })

  it('con datos de prueba anima los pasos y muestra el resultado de ejemplo, sin llamar a la API', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout'] })
    const fetchMock = await show()
    await click(screen.getByRole('radio', { name: text.stage.modeSample }))
    await run()
    expect(screen.getByRole('button', { name: text.stage.running })).toBeDisabled()
    await settle()
    await waitFor(() => expect(screen.getByText(text.result.sampleBadge)).toBeInTheDocument())
    expect(screen.getByText(/La limpieza dental cuesta ₡25 000/)).toBeInTheDocument()
    expect(screen.getByText(text.result.okBadge)).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('con IA en vivo muestra lo que respondió la IA y que fue en vivo', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout'] })
    const sample = DEMO_SAMPLES['atencion-precio']
    const live = { run: { scenario: 'atencion-precio', agent: 'atencion', result: 'ok', output: { ...sample.output, respuesta: 'Respuesta escrita ahora mismo por la IA.' }, reviewReason: null, tools: [{ name: 'buscar_catalogo', ok: true }], steps: 2, durationMs: 4200, tokens: 1830 } }
    const fetchMock = await show(vi.fn(() => json(live)))
    await click(screen.getByRole('radio', { name: text.stage.modeLive }))
    await run()
    await settle()
    await waitFor(() => expect(screen.getByText(text.result.liveBadge)).toBeInTheDocument())
    expect(screen.getByText('Respuesta escrita ahora mismo por la IA.')).toBeInTheDocument()
    expect(screen.getByText(/4,2 s/)).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('/public/agent-demo/run'), expect.objectContaining({ method: 'POST', body: JSON.stringify({ scenario: 'atencion-precio' }) }))
  })

  it('si la IA en vivo falla, avisa y muestra el resultado de ejemplo', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout'] })
    await show(vi.fn(() => json({ error: 'La IA no pudo completar la demostración', code: 'demo_failed' }, 502)))
    await click(screen.getByRole('radio', { name: text.stage.modeLive }))
    await run()
    await settle()
    await waitFor(() => expect(screen.getByText(text.result.sampleBadge)).toBeInTheDocument())
    expect(screen.getByText(text.notices.failed)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: text.stage.retryLive })).toBeInTheDocument()
  })

  it('al elegir otro agente cambia la empresa y el caso, y borra el resultado anterior', async () => {
    await show()
    await click(screen.getByRole('button', { name: new RegExp(text.agents.logistica.name) }))
    expect(screen.getByText('Distribuidora La Meseta')).toBeInTheDocument()
    expect(screen.getByText(text.scenarios['logistica-rutas'].request)).toBeInTheDocument()
    expect(screen.queryByText(text.result.title)).not.toBeInTheDocument()
  })

  it('un agente con dos casos deja elegir entre ellos', async () => {
    await show()
    await click(screen.getByRole('button', { name: text.scenarios['atencion-queja'].title }))
    expect(screen.getByText(text.scenarios['atencion-queja'].request)).toBeInTheDocument()
  })
})
