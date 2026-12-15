import { afterEach, expect, it, vi } from 'vitest'
import { useAgentSection } from './useAgentSection'
import { act, flush, renderHook } from '../test/hook'
import type { PanelAgent } from '../services/tenantPanelService'

const agent = {
  code: 'cobros', slug: 'collections', name: 'Cobros', area: 'Finanzas', description: '', inputExample: {},
  form: [], licensed: true, canRun: true, actions: [],
} as unknown as PanelAgent

const RUN = { id: 'r1', agent: 'cobros', trigger: 'user', inputSummary: '', result: 'ok', output: { total: 1 }, reviewReason: null, error: null, durationMs: 5, executedAt: '2026-12-15T16:00:00Z' }

afterEach(() => vi.unstubAllGlobals())

it('un pedido abre la ventana: primero trabajando, luego el resultado; cerrarla la oculta', async () => {
  let reply!: (value: Response) => void
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit = {}) => {
    if (init.method === 'POST') return new Promise<Response>((resolve) => (reply = resolve))
    return new Response(JSON.stringify(url.includes('/agent-runs') ? { runs: [] } : {}), { status: 200 })
  }))
  const s = renderHook(() => useAgentSection(() => agent))
  await flush()
  expect(s.popup()).toBe(false)

  const running = s.run()
  await flush()
  expect(s.popup()).toBe(true)
  expect(s.state().status).toBe('sending')

  reply(new Response(JSON.stringify({ run: RUN }), { status: 200 }))
  await act(() => running)
  expect(s.state().status).toBe('ok')
  expect(s.selected()?.id).toBe('r1')

  s.closePopup()
  expect(s.popup()).toBe(false)
})
