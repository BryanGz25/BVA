import { afterEach, expect, it, vi } from 'vitest'
import { LiveSubscriptions } from './live-subscriptions'
import { subscriptionConfirmation as text } from '../../content/es'
import { click, findByRole, render, screen, waitFor } from '../../test/render'

afterEach(() => vi.unstubAllGlobals())
it('solo cancela la suscripción después de confirmar', async () => {
  const fetchMock = vi.fn(async (_url: string, init: RequestInit = {}) => new Response(JSON.stringify(
    init.method === 'PATCH' ? {} : { items: [{ id: 3, tenant: 'Empresa', plan: 'growth', billingCycle: 'monthly', price: '30000', currency: 'CRC', currentPeriodEnd: '2026-12-01', status: 'active' }], pages: 1 },
  ), { status: 200 }))
  vi.stubGlobal('fetch', fetchMock)
  await render(LiveSubscriptions)
  await click(await findByRole('button', { name: 'Cancelar: Empresa' }))
  expect(screen.getByRole('alertdialog', { name: text.question })).toBeInTheDocument()
  const changes = () => fetchMock.mock.calls.filter(([, init]) => init?.method === 'PATCH')
  expect(changes()).toHaveLength(0)
  await click(screen.getByRole('button', { name: text.no }))
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  expect(changes()).toHaveLength(0)
  await click(screen.getByRole('button', { name: 'Cancelar: Empresa' }))
  await click(screen.getByRole('button', { name: text.yes }))
  await waitFor(() => expect(changes()).toHaveLength(1))
  expect(JSON.parse(String(changes()[0]![1]?.body))).toEqual({ status: 'cancelled' })
})
