import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import LiveSubscriptions from './LiveSubscriptions'
import { subscriptionConfirmation as text } from '../../content/es'

vi.mock('./LiveNewSubscription', () => ({ default: () => null }))
vi.mock('./LiveRegisterPayment', () => ({ default: () => null }))
afterEach(() => vi.unstubAllGlobals())
it('solo cancela la suscripción después de confirmar', async () => {
  const fetchMock = vi.fn(async (_url: string, init: RequestInit = {}) => new Response(JSON.stringify(
    init.method === 'PATCH' ? {} : { items: [{ id: 3, tenant: 'Empresa', plan: 'growth', billingCycle: 'monthly', price: '30000', currency: 'CRC', currentPeriodEnd: '2026-12-01', status: 'active' }], pages: 1 },
  ), { status: 200 }))
  vi.stubGlobal('fetch', fetchMock)
  render(<LiveSubscriptions />)
  fireEvent.click(await screen.findByRole('button', { name: 'Cancelar: Empresa' }))
  expect(screen.getByRole('alertdialog', { name: text.question })).toBeInTheDocument()
  const changes = () => fetchMock.mock.calls.filter(([, init]) => init?.method === 'PATCH')
  expect(changes()).toHaveLength(0)
  fireEvent.click(screen.getByRole('button', { name: text.no }))
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  expect(changes()).toHaveLength(0)
  fireEvent.click(screen.getByRole('button', { name: 'Cancelar: Empresa' }))
  fireEvent.click(screen.getByRole('button', { name: text.yes }))
  await waitFor(() => expect(changes()).toHaveLength(1))
  expect(JSON.parse(String(changes()[0][1]?.body))).toEqual({ status: 'cancelled' })
})
