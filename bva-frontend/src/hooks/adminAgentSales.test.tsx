import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import LiveAgentSales from '../components/admin/LiveAgentSales'
import { adminAgentSales as text } from '../content/es'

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
  const fetcher = vi.fn(async (url: string, _init?: RequestInit) =>
    new Response(JSON.stringify(url.includes('/tenants?') ? { items: [] } : sales)),
  )
  vi.stubGlobal('fetch', fetcher)
  return fetcher
}
const posts = (fetcher: ReturnType<typeof server>) => fetcher.mock.calls.filter(([, init]) => init?.method === 'POST')

describe('venta de agentes en el panel', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('pausar pide confirmación antes de llamar al servidor', async () => {
    const fetcher = server()
    render(<LiveAgentSales />)
    fireEvent.click(await screen.findByRole('button', { name: `${text.pause}: Alfa` }))
    expect(posts(fetcher)).toHaveLength(0)
    fireEvent.click(screen.getByRole('button', { name: text.pauseYes }))
    await waitFor(() => expect(posts(fetcher)[0]?.[0]).toContain('/subscriptions/5/pause'))
  })

  it('filtra por empresa y muestra el margen', async () => {
    server()
    render(<LiveAgentSales />)
    expect(await screen.findByText(/\(75 %\)/)).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText(text.filterCompany), { target: { value: '2' } })
    expect(screen.queryByRole('button', { name: `${text.pause}: Alfa` })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: `${text.pause}: Zeta` })).toBeInTheDocument()
  })
})
