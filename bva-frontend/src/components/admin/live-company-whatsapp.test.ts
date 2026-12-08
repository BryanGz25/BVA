import { afterEach, expect, it, vi } from 'vitest'
import { LiveCompanyWhatsapp } from './live-company-whatsapp'
import { adminLive, panel } from '../../content/es'
import { click, findByAltText, findByLabelText, findByText, render, screen, type, waitFor } from '../../test/render'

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
  await render(LiveCompanyWhatsapp, { tenantId: '7' })

  expect(await findByText(text.offAdmin)).toBeInTheDocument()
  await click(screen.getByRole('button', { name: admin.enable }))
  expect(await findByText(admin.enabled)).toBeInTheDocument()
  const put = fetchMock.mock.calls.find(([, init]) => init?.method === 'PUT')!
  expect(put[0]).toContain('/admin/tenants/7/whatsapp')
  expect(JSON.parse(String(put[1]?.body))).toEqual({ enabled: true })

  await click(screen.getByRole('button', { name: text.connect }))
  expect(await findByText(text.scan)).toBeInTheDocument()
  expect(await findByAltText(text.qrAlt)).toHaveAttribute('src', 'data:image/png;base64,iVBORw0KGgo=')
})

it('la mensualidad solo se guarda con un monto válido', async () => {
  const fetchMock = vi.fn(async (_url: string, init: RequestInit = {}) =>
    Response.json({ connection: { enabled: true, purpose: 'sales', monthlyPrice: init.method === 'PUT' ? '12900.00' : '9900.00', configured: false, state: 'off', phone: null, name: null } }))
  vi.stubGlobal('fetch', fetchMock)
  await render(LiveCompanyWhatsapp, { tenantId: '7' })
  const field = await findByLabelText(admin.price)
  expect(field).toHaveValue(9900)
  expect(screen.getByText(text.notConfigured)).toBeInTheDocument()
  await type(field, '')
  expect(screen.getByRole('button', { name: admin.savePrice })).toBeDisabled()
  await type(field, '12900')
  await click(screen.getByRole('button', { name: admin.savePrice }))
  await waitFor(() => expect(screen.getByText(admin.priceSaved)).toBeInTheDocument())
  const put = fetchMock.mock.calls.find(([, init]) => init?.method === 'PUT')!
  expect(JSON.parse(String(put[1]?.body))).toEqual({ monthlyPrice: 12900 })
})
