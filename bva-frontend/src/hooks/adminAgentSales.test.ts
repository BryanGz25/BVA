import { afterEach, describe, expect, it, vi } from 'vitest'
import { LiveAgentSales } from '../components/admin/live-agent-sales'
import { adminAgentSales as text } from '../content/es'
import { click, findByRole, findByText, render, screen, type, waitFor } from '../test/render'

const sub = (id: string, tenantId: string, tenantName: string, status: string) => ({
  id, tenantId, tenantName, status, agents: [{ code: 'facturas', name: 'Facturas' }], total: '100', provider: 'onvo',
  currentPeriodEnd: '2026-12-31T12:00:00Z', graceUntil: null,
})
const sales = {
  purchaseProvider: 'onvo',
  summary: { activeSubscriptions: 2, inGrace: 0, paused: 0, monthlyRecurring: '200', revenueThisMonth: '200', aiCostThisMonth: '50', ordersInReview: 0 },
  products: [],
  subscriptions: [sub('5', '1', 'Alfa', 'active'), sub('6', '2', 'Zeta', 'active')],
  orders: [],
  quotas: [],
}

function server() {
  const fetcher = vi.fn(async (url: string, _init?: RequestInit) => new Response(JSON.stringify(url.includes('/tenants?') ? { items: [] } : sales)))
  vi.stubGlobal('fetch', fetcher)
  return fetcher
}
const posts = (fetcher: ReturnType<typeof server>) => fetcher.mock.calls.filter(([, init]) => init?.method === 'POST')

describe('venta de agentes en el panel', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('pausar pide confirmación antes de llamar al servidor', async () => {
    const fetcher = server()
    await render(LiveAgentSales)
    await click(await findByRole('tab', { name: text.tabs.analytics }))
    await click(await findByRole('button', { name: `${text.pause}: Alfa` }))
    expect(posts(fetcher)).toHaveLength(0)
    await click(screen.getByRole('button', { name: text.pauseYes }))
    await waitFor(() => expect(posts(fetcher)[0]?.[0]).toContain('/subscriptions/5/pause'))
  })

  it('filtra por empresa y muestra el margen', async () => {
    server()
    await render(LiveAgentSales)
    await click(await findByRole('tab', { name: text.tabs.analytics }))
    expect(await findByText(/\(75 %\)/)).toBeInTheDocument()
    await type(screen.getByLabelText(text.filterCompany), '2')
    expect(screen.queryByRole('button', { name: `${text.pause}: Alfa` })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: `${text.pause}: Zeta` })).toBeInTheDocument()
  })

  it('asigna agentes: elige la empresa, marca y envía solo lo que cambió, sin plazo', async () => {
    const licenses = { moduleEnabled: true, licenses: [
      { code: 'facturas', name: 'Facturas', area: 'a', licensed: true, activeFrom: '2026-12-01T12:00:00Z', activeUntil: null },
      { code: 'rrhh', name: 'Recursos humanos', area: 'a', licensed: false, activeFrom: null, activeUntil: null },
    ] }
    const fetcher = vi.fn(async (url: string, _init?: RequestInit) => {
      if (url.includes('/agent-licenses')) return new Response(JSON.stringify(licenses))
      return new Response(JSON.stringify(url.includes('/tenants?') ? { items: [{ id: '1', name: 'Alfa' }] } : sales))
    })
    vi.stubGlobal('fetch', fetcher)
    await render(LiveAgentSales)
    await waitFor(() => expect(screen.getAllByRole('combobox', { name: text.assign.company })).toHaveLength(2))
    await type(screen.getAllByRole('combobox', { name: text.assign.company })[0], '1')
    await click(await findByRole('checkbox', { name: /Recursos humanos/ }))
    await click(screen.getByRole('button', { name: text.assign.save(1) }))
    await waitFor(() => {
      const put = fetcher.mock.calls.find(([, init]) => init?.method === 'PUT')
      expect(put?.[0]).toContain('/tenants/1/agent-licenses')
      expect(JSON.parse(String(put?.[1]?.body))).toEqual({ agents: { rrhh: true }, months: null })
    })
  })
})
