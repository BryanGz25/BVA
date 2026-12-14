import { afterEach, describe, expect, it, vi } from 'vitest'
import { PanelAgentStore } from '../components/panel/panel-agent-store'
import { LiveAgentSales } from '../components/admin/live-agent-sales'
import type { Store, Subscription } from '../services/agentStoreService'
import { agentStore as text, adminAgentSales as admin } from '../content/es'
import { click, findByLabelText, findByRole, findByText, render, routeTo, screen, type, waitFor } from '../test/render'

const product = {
  id: '1', kind: 'agent' as const, code: 'facturas', name: 'Facturas', price: '100', tax: '13', total: '113',
  currency: 'CRC' as const, includedRuns: 100, agents: [], isActive: true,
}
const subscription: Subscription = {
  id: '3', kind: 'agent', productCode: 'facturas', agents: [{ code: 'facturas', name: 'Facturas' }], subtotal: '100', tax: '13',
  total: '113', currency: 'CRC', status: 'active', currentPeriodStart: '2026-12-01', currentPeriodEnd: '2027-01-01',
  graceUntil: null, pausedReason: null, cancelAtPeriodEnd: false, cancelledAt: null, provider: 'simulated',
}
const store: Store = {
  purchase: { enabled: true, provider: 'simulated', mode: 'test', providers: [{ name: 'simulated', mode: 'test' }], crcPerUsd: 510 },
  taxRate: 13,
  termsVersion: 'v1',
  trial: { available: false, days: 7, runs: 10, used: null },
  products: [product],
  licensed: [],
  subscriptions: [subscription],
  quotas: [],
  payments: [],
  orders: [
    {
      id: '9', kind: 'agent', productCode: 'facturas', agents: [], quantity: 1, extraRuns: 0, subtotal: '100', tax: '13', total: '113',
      currency: 'CRC', status: 'pending', provider: 'simulated', charge: null, checkoutUrl: '/panel?tab=agentes&pago=9', expiresAt: null,
      paidAt: null, createdAt: '2026-12-01',
    },
  ],
}
function server(data = store) {
  const fetcher = vi.fn(async (_url: string, init?: RequestInit) => new Response(JSON.stringify(init?.method === 'POST' ? {} : data)))
  vi.stubGlobal('fetch', fetcher)
  return fetcher
}
async function show(role: 'owner' | 'viewer' = 'owner') {
  const router = await routeTo('/panel?tab=agentes&pago=9')
  await render(PanelAgentStore, { role, company: 'BVA' })
  return router
}
afterEach(() => vi.unstubAllGlobals())

describe('flujos de la tienda', () => {
  it('ofrece una sola prueba y envía el agente seleccionado', async () => {
    const fetcher = server({ ...store, trial: { ...store.trial, available: true }, products: [product, { ...product, id: '2', code: 'ventas', name: 'Ventas' }] })
    await show()
    const select = await findByRole('combobox', { name: text.agent })
    expect(screen.getAllByRole('button', { name: text.try })).toHaveLength(1)
    await type(select, 'ventas')
    await click(screen.getByRole('button', { name: text.try }))
    await waitFor(() =>
      expect(fetcher).toHaveBeenCalledWith(expect.stringContaining('/trial'), expect.objectContaining({ body: JSON.stringify({ agentCode: 'ventas' }) })),
    )
  })

  it('desplaza la compra y enfoca las condiciones sin aceptarlas', async () => {
    const scroll = vi.fn()
    server()
    await show()
    const buy = await findByRole('button', { name: text.buy })
    const original = Element.prototype.scrollIntoView
    Element.prototype.scrollIntoView = scroll
    try {
      await click(buy)
      await waitFor(() => expect(screen.getByRole('checkbox')).toHaveFocus())
      expect(scroll).toHaveBeenCalledWith({ block: 'center', behavior: 'smooth' })
      expect(screen.getByRole('checkbox')).not.toBeChecked()
    } finally {
      Element.prototype.scrollIntoView = original
    }
  })

  it('el viewer consulta sin botones de compra, cancelación o simulación', async () => {
    server()
    await show('viewer')
    await findByText(text.catalog)
    expect(screen.queryByRole('button', { name: text.buy })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: text.cancel })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: text.approve })).not.toBeInTheDocument()
  })

  it('requiere aceptar condiciones y confirma la cancelación en línea', async () => {
    const fetcher = server()
    await show()
    await click(await findByRole('button', { name: text.buy }))
    expect(screen.getAllByRole('button', { name: text.buy })[1]).toBeDisabled()
    await click(screen.getByRole('checkbox'))
    expect(screen.getAllByRole('button', { name: text.buy })[1]).toBeEnabled()
    await click(screen.getByRole('button', { name: text.cancel }))
    expect(fetcher.mock.calls.filter((c) => c[1]?.method === 'POST')).toHaveLength(0)
    await click(screen.getByRole('button', { name: text.confirm }))
    await waitFor(() =>
      expect(fetcher).toHaveBeenCalledWith(expect.stringContaining('/subscriptions/3/cancel'), expect.objectContaining({ method: 'POST', credentials: 'include' })),
    )
  })

  it.each([
    ['paid', text.approve],
    ['failed', text.reject],
  ])('simula %s y limpia el pago sin perder la pestaña', async (outcome, label) => {
    const fetcher = server()
    const router = await show()
    await click(await findByRole('button', { name: label }))
    await waitFor(() =>
      expect(fetcher).toHaveBeenCalledWith(expect.stringContaining('/orders/9/simulate'), expect.objectContaining({ body: JSON.stringify({ outcome }) })),
    )
    await waitFor(() => expect(router.url).toBe('/panel?tab=agentes'))
    expect(screen.queryByRole('button', { name: text.approve })).not.toBeInTheDocument()
  })

  it('oculta simulación en ONVO y ofrece contacto sin pasarela', async () => {
    server({ ...store, purchase: { enabled: false, provider: 'onvo', mode: 'test', providers: [], crcPerUsd: 510 } })
    await show()
    await findByRole('button', { name: text.contact })
    expect(screen.queryByRole('button', { name: text.approve })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: text.buy })).not.toBeInTheDocument()
  })

  it('recarga condiciones desactualizadas y conserva el código del servidor', async () => {
    const fetcher = server()
    await show()
    await click(await findByRole('button', { name: text.buy }))
    await click(screen.getByRole('checkbox'))
    fetcher.mockImplementationOnce(async () => new Response(JSON.stringify({ error: 'Condiciones cambiaron', code: 'terms_outdated' }), { status: 409 }))
    await click(screen.getAllByRole('button', { name: text.buy })[1])
    await findByText('Condiciones cambiaron')
    await waitFor(() => expect(screen.getByRole('checkbox')).not.toBeChecked())
  })

  it('ofrece extras solo para licencias que no son de prueba y limita los bloques', async () => {
    server({
      ...store,
      products: [...store.products, { ...product, id: '2', kind: 'extra_runs', code: 'extra100' }],
      quotas: [
        { agentCode: 'facturas', agentName: 'Facturas', source: 'paid', includedRuns: 100, usedRuns: 75, extraRuns: 0, periodStart: '2026-12-01', periodEnd: '2027-01-01' },
        { agentCode: 'ventas', agentName: 'Ventas', source: 'trial', includedRuns: 10, usedRuns: 1, extraRuns: 0, periodStart: '2026-12-01', periodEnd: '2027-01-01' },
      ],
    })
    await show()
    const blocks = await findByLabelText(text.blocks)
    expect(screen.getAllByRole('button', { name: text.extra })).toHaveLength(1)
    await type(blocks, '20')
    expect(blocks).toHaveValue(10)
    await click(screen.getByRole('button', { name: text.extra }))
    expect(screen.getByLabelText(text.extraTerms)).not.toBeChecked()
    expect(screen.queryByLabelText(text.terms)).not.toBeInTheDocument()
  })

  it('admin guarda precio sin IVA y muestra compras en revisión', async () => {
    const fetcher = vi.fn(async (url: string) =>
      new Response(
        JSON.stringify(
          url.includes('/tenants?')
            ? { items: [{ id: '1', name: 'BVA' }] }
            : {
                purchaseProvider: 'simulated',
                summary: { activeSubscriptions: 1, inGrace: 0, paused: 0, monthlyRecurring: '100', revenueThisMonth: '100', aiCostThisMonth: '20', ordersInReview: 1 },
                products: [product],
                subscriptions: [],
                orders: [{ ...store.orders[0], status: 'review', tenantId: '1', tenantName: 'BVA', reviewReason: 'Revisar referencia' }],
                quotas: [],
              },
        ),
      ),
    )
    vi.stubGlobal('fetch', fetcher)
    await render(LiveAgentSales)
    await click(await findByRole('tab', { name: admin.tabs.analytics }))
    await findByText('Revisar referencia')
    await click(screen.getByRole('tab', { name: admin.tabs.prices }))
    await type(screen.getByLabelText(admin.price), '200')
    await click(screen.getByRole('button', { name: admin.save }))
    await waitFor(() =>
      expect(fetcher).toHaveBeenCalledWith(
        expect.stringContaining('/products/1'),
        expect.objectContaining({ method: 'PUT', body: JSON.stringify({ price: '200', includedRuns: 100, isActive: true }) }),
      ),
    )
  })
})
