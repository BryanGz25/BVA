import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import PanelAgentStore from '../components/panel/PanelAgentStore'
import LiveAgentSales from '../components/admin/LiveAgentSales'
import type { Store, Subscription } from '../services/agentStoreService'
import { agentStore as text, adminAgentSales as admin } from '../content/es'
const product = {
  id: '1',
  kind: 'agent' as const,
  code: 'facturas',
  name: 'Facturas',
  price: '100',
  tax: '13',
  total: '113',
  currency: 'CRC' as const,
  includedRuns: 100,
  agents: [],
  isActive: true,
}
const subscription: Subscription = {
  id: '3',
  kind: 'agent',
  productCode: 'facturas',
  agents: [{ code: 'facturas', name: 'Facturas' }],
  subtotal: '100',
  tax: '13',
  total: '113',
  currency: 'CRC',
  status: 'active',
  currentPeriodStart: '2026-12-01',
  currentPeriodEnd: '2027-01-01',
  graceUntil: null,
  pausedReason: null,
  cancelAtPeriodEnd: false,
  cancelledAt: null,
  provider: 'simulated',
}
const store: Store = {
  purchase: { enabled: true, provider: 'simulated', mode: 'test' },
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
      id: '9',
      kind: 'agent',
      productCode: 'facturas',
      agents: [],
      quantity: 1,
      extraRuns: 0,
      subtotal: '100',
      tax: '13',
      total: '113',
      currency: 'CRC',
      status: 'pending',
      provider: 'simulated',
      checkoutUrl: '/panel?tab=agentes&pago=9',
      expiresAt: null,
      paidAt: null,
      createdAt: '2026-12-01',
    },
  ],
}
function server(data = store) {
  const fetcher = vi.fn(
    async (_url: string, init?: RequestInit) =>
      new Response(JSON.stringify(init?.method === 'POST' ? {} : data)),
  )
  vi.stubGlobal('fetch', fetcher)
  return fetcher
}
function Location() {
  const location = useLocation()
  return <output aria-label="ubicaci?n">{location.search}</output>
}
function show(role: 'owner' | 'viewer' = 'owner') {
  render(
    <MemoryRouter initialEntries={['/panel?tab=agentes&pago=9']}>
      <Location />
      <PanelAgentStore role={role} company="BVA" onChange={() => {}} />
    </MemoryRouter>,
  )
}
afterEach(() => vi.unstubAllGlobals())
describe('flujos de la tienda', () => {
  it('ofrece una sola prueba y env?a el agente seleccionado', async () => {
    const fetcher = server({
      ...store,
      trial: { ...store.trial, available: true },
      products: [product, { ...product, id: '2', code: 'ventas', name: 'Ventas' }],
    })
    show()
    const select = await screen.findByRole('combobox', { name: text.agent })
    expect(screen.getAllByRole('button', { name: text.try })).toHaveLength(1)
    fireEvent.change(select, { target: { value: 'ventas' } })
    fireEvent.click(screen.getByRole('button', { name: text.try }))
    await waitFor(() =>
      expect(fetcher).toHaveBeenCalledWith(
        expect.stringContaining('/trial'),
        expect.objectContaining({ body: JSON.stringify({ agentCode: 'ventas' }) }),
      ),
    )
  })
  it('desplaza la compra y enfoca las condiciones sin aceptarlas', async () => {
    const scroll = vi.fn()
    server()
    show()
    const buy = await screen.findByRole('button', { name: text.buy })
    const original = Element.prototype.scrollIntoView
    Element.prototype.scrollIntoView = scroll
    try {
      fireEvent.click(buy)
      await waitFor(() => expect(screen.getByRole('checkbox')).toHaveFocus())
      expect(scroll).toHaveBeenCalledWith({ block: 'center', behavior: 'smooth' })
      expect(screen.getByRole('checkbox')).not.toBeChecked()
    } finally {
      Element.prototype.scrollIntoView = original
    }
  })
  it('el viewer consulta sin botones de compra, cancelacion o simulacion', async () => {
    server()
    show('viewer')
    await screen.findByText(text.catalog)
    expect(screen.queryByRole('button', { name: text.buy })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: text.cancel })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: text.approve })).not.toBeInTheDocument()
  })
  it('requiere aceptar condiciones y confirma la cancelacion en linea', async () => {
    const fetcher = server()
    show()
    fireEvent.click(await screen.findByRole('button', { name: text.buy }))
    expect(screen.getAllByRole('button', { name: text.buy })[1]).toBeDisabled()
    fireEvent.click(screen.getByRole('checkbox'))
    expect(screen.getAllByRole('button', { name: text.buy })[1]).toBeEnabled()
    fireEvent.click(screen.getByRole('button', { name: text.cancel }))
    expect(fetcher.mock.calls.filter((c) => c[1]?.method === 'POST')).toHaveLength(0)
    fireEvent.click(screen.getByRole('button', { name: text.confirm }))
    await waitFor(() =>
      expect(fetcher).toHaveBeenCalledWith(
        expect.stringContaining('/subscriptions/3/cancel'),
        expect.objectContaining({ method: 'POST', credentials: 'include' }),
      ),
    )
  })
  it.each([
    ['paid', text.approve],
    ['failed', text.reject],
  ])('simula %s y limpia el pago sin perder la pesta?a', async (outcome, label) => {
    const fetcher = server()
    show()
    fireEvent.click(await screen.findByRole('button', { name: label }))
    await waitFor(() =>
      expect(fetcher).toHaveBeenCalledWith(
        expect.stringContaining('/orders/9/simulate'),
        expect.objectContaining({ body: JSON.stringify({ outcome }) }),
      ),
    )
    await waitFor(() =>
      expect(screen.getByLabelText('ubicaci?n')).toHaveTextContent(/^\?tab=agentes$/),
    )
    expect(screen.queryByRole('button', { name: text.approve })).not.toBeInTheDocument()
  })
  it('oculta simulacion en ONVO y ofrece contacto sin pasarela', async () => {
    server({ ...store, purchase: { enabled: false, provider: 'onvo', mode: 'test' } })
    show()
    await screen.findByRole('button', { name: text.contact })
    expect(screen.queryByRole('button', { name: text.approve })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: text.buy })).not.toBeInTheDocument()
  })
  it('recarga condiciones desactualizadas y conserva el codigo del servidor', async () => {
    const fetcher = server()
    show()
    fireEvent.click(await screen.findByRole('button', { name: text.buy }))
    fireEvent.click(screen.getByRole('checkbox'))
    fetcher.mockImplementationOnce(
      async () =>
        new Response(JSON.stringify({ error: 'Condiciones cambiaron', code: 'terms_outdated' }), {
          status: 409,
        }),
    )
    fireEvent.click(screen.getAllByRole('button', { name: text.buy })[1])
    await screen.findByText('Condiciones cambiaron')
    await waitFor(() => expect(screen.getByRole('checkbox')).not.toBeChecked())
  })
  it('ofrece extras solo para licencias que no son de prueba y limita los bloques', async () => {
    server({
      ...store,
      products: [...store.products, { ...product, id: '2', kind: 'extra_runs', code: 'extra100' }],
      quotas: [
        {
          agentCode: 'facturas',
          agentName: 'Facturas',
          source: 'paid',
          includedRuns: 100,
          usedRuns: 75,
          extraRuns: 0,
          periodStart: '2026-12-01',
          periodEnd: '2027-01-01',
        },
        {
          agentCode: 'ventas',
          agentName: 'Ventas',
          source: 'trial',
          includedRuns: 10,
          usedRuns: 1,
          extraRuns: 0,
          periodStart: '2026-12-01',
          periodEnd: '2027-01-01',
        },
      ],
    })
    show()
    const blocks = await screen.findByLabelText(text.blocks)
    expect(screen.getAllByRole('button', { name: text.extra })).toHaveLength(1)
    fireEvent.change(blocks, { target: { value: '20' } })
    expect(blocks).toHaveValue(10)
    fireEvent.click(screen.getByRole('button', { name: text.extra }))
    expect(screen.getByLabelText(text.extraTerms)).not.toBeChecked()
    expect(screen.queryByLabelText(text.terms)).not.toBeInTheDocument()
  })
  it('admin guarda precio sin IVA y muestra compras en revision', async () => {
    const fetcher = vi.fn(
      async (url: string) =>
        new Response(
          JSON.stringify(
            url.includes('/tenants?')
              ? { items: [{ id: '1', name: 'BVA' }] }
              : {
                  purchaseProvider: 'simulated',
                  summary: {
                    activeSubscriptions: 1,
                    inGrace: 0,
                    paused: 0,
                    monthlyRecurring: '100',
                    revenueThisMonth: '100',
                    aiCostThisMonth: '20',
                    ordersInReview: 1,
                  },
                  products: [product],
                  subscriptions: [],
                  orders: [
                    {
                      ...store.orders[0],
                      status: 'review',
                      tenantId: '1',
                      tenantName: 'BVA',
                      reviewReason: 'Revisar referencia',
                    },
                  ],
                  quotas: [],
                },
          ),
        ),
    )
    vi.stubGlobal('fetch', fetcher)
    render(<LiveAgentSales />)
    await screen.findByText('Revisar referencia')
    fireEvent.change(screen.getByLabelText(admin.price), { target: { value: '200' } })
    fireEvent.click(screen.getByRole('button', { name: admin.save }))
    await waitFor(() =>
      expect(fetcher).toHaveBeenCalledWith(
        expect.stringContaining('/products/1'),
        expect.objectContaining({
          method: 'PUT',
          body: JSON.stringify({ price: '200', includedRuns: 100, isActive: true }),
        }),
      ),
    )
  })
})
