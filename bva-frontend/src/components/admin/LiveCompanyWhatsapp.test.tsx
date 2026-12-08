import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import LiveCompanyWhatsapp from './LiveCompanyWhatsapp'
import { adminLive, panel } from '../../content/es'

const text = panel.whatsapp.connection
const admin = adminLive.detail.whatsapp

afterEach(() => vi.unstubAllGlobals())

it('BVA activa el servicio, conecta el número y ve el QR para escanear', async () => {
  let connection = { enabled: false, purpose: 'support', monthlyPrice: '9900.00', configured: true, state: 'off', phone: null, name: null }
  const fetchMock = vi.fn(async (url: string, init: RequestInit = {}) => {
    if (url.endsWith('/qr')) return Response.json({ qr: 'data:image/png;base64,iVBORw0KGgo=' })
    if (init.method === 'PUT') connection = { ...connection, ...JSON.parse(String(init.body)), state: 'missing' }
    if (init.method === 'POST') connection = { ...connection, state: 'SCAN_QR_CODE' }
    return Response.json({ connection })
  })
  vi.stubGlobal('fetch', fetchMock)
  render(<LiveCompanyWhatsapp tenantId="7" />)

  expect(await screen.findByText(text.offAdmin)).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: admin.enable }))
  expect(await screen.findByText(admin.enabled)).toBeInTheDocument()
  const put = fetchMock.mock.calls.find(([, init]) => init?.method === 'PUT')!
  expect(put[0]).toContain('/admin/tenants/7/whatsapp')
  expect(JSON.parse(String(put[1]?.body))).toEqual({ enabled: true })

  fireEvent.click(screen.getByRole('button', { name: text.connect }))
  expect(await screen.findByText(text.scan)).toBeInTheDocument()
  expect(await screen.findByAltText(text.qrAlt)).toHaveAttribute('src', 'data:image/png;base64,iVBORw0KGgo=')
})

it('la mensualidad solo se guarda con un monto válido', async () => {
  const fetchMock = vi.fn(async (_url: string, init: RequestInit = {}) =>
    Response.json({ connection: { enabled: true, purpose: 'sales', monthlyPrice: init.method === 'PUT' ? '12900.00' : '9900.00', configured: false, state: 'off', phone: null, name: null } }))
  vi.stubGlobal('fetch', fetchMock)
  render(<LiveCompanyWhatsapp tenantId="7" />)
  const field = await screen.findByLabelText(admin.price)
  expect(field).toHaveValue(9900)
  expect(screen.getByText(text.notConfigured)).toBeInTheDocument()
  fireEvent.change(field, { target: { value: '' } })
  expect(screen.getByRole('button', { name: admin.savePrice })).toBeDisabled()
  fireEvent.change(field, { target: { value: '12900' } })
  fireEvent.click(screen.getByRole('button', { name: admin.savePrice }))
  await waitFor(() => expect(screen.getByText(admin.priceSaved)).toBeInTheDocument())
  const put = fetchMock.mock.calls.find(([, init]) => init?.method === 'PUT')!
  expect(JSON.parse(String(put[1]?.body))).toEqual({ monthlyPrice: 12900 })
})
