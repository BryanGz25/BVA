import { afterEach, describe, expect, it, vi } from 'vitest'
import { TrackingPage } from './tracking-page'
import { PATHS } from '../routing/paths'
import { click, findByText, render, routeTo, screen, type, waitFor } from '../test/render'

const CODE = 'BVA-12-ABCD2345'
const base = {
  code: CODE,
  type: 'contact',
  status: 'in_progress',
  offering: null,
  message: 'Quiero un agente de cobros.',
  messages: [{ id: 1, sender: 'bva', body: 'Con gusto, ¿cuántos clientes tiene?', createdAt: '2026-12-10T15:00:00Z' }],
  createdAt: '2026-12-09T15:00:00Z',
  updatedAt: '2026-12-10T15:00:00Z',
}
const json = (body: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status }))

async function show(fetchMock: ReturnType<typeof vi.fn>) {
  vi.stubGlobal('fetch', fetchMock)
  await routeTo(PATHS.tracking, { tracking: { code: CODE, email: 'ana@correo.cr' } })
  await render(TrackingPage)
}

afterEach(() => vi.unstubAllGlobals())

describe('seguimiento de una solicitud', () => {
  it('muestra la solicitud, la conversación y envía un mensaje nuevo con el código y el correo', async () => {
    const sent = { ...base, messages: [...base.messages, { id: 2, sender: 'client', body: 'Unos 80.', createdAt: '2026-12-10T16:00:00Z' }] }
    const fetchMock = vi.fn((url: string, _init?: RequestInit) => (String(url).endsWith('/requests/track/messages') ? json(sent, 201) : json(base)))
    await show(fetchMock)

    expect(await findByText('Quiero un agente de cobros.')).toBeInTheDocument()
    expect(screen.getByText('Con gusto, ¿cuántos clientes tiene?')).toBeInTheDocument()

    await type(screen.getByLabelText('Escribir un mensaje sobre esta solicitud'), 'Unos 80.')
    await click(screen.getByRole('button', { name: 'Enviar mensaje' }))

    expect(await findByText('Unos 80.')).toBeInTheDocument()
    expect(screen.getByText(/Mensaje enviado/)).toBeInTheDocument()
    const call = fetchMock.mock.calls.find(([url]) => String(url).endsWith('/requests/track/messages'))!
    expect(JSON.parse(String(call[1]?.body))).toEqual({ code: CODE, email: 'ana@correo.cr', body: 'Unos 80.' })
  })

  it('una solicitud cerrada no deja escribir y pide una nueva', async () => {
    await show(vi.fn(() => json({ ...base, status: 'closed' })))
    expect(await findByText(/ya no recibe mensajes/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Enviar mensaje' })).not.toBeInTheDocument()
  })

  it('si el servidor rechaza el mensaje, lo explica y conserva lo escrito', async () => {
    const fetchMock = vi.fn((url: string) =>
      String(url).endsWith('/requests/track/messages') ? json({ error: 'Cerrada' }, 409) : json(base),
    )
    await show(fetchMock)
    const box = await waitFor(() => screen.getByLabelText('Escribir un mensaje sobre esta solicitud'))
    await type(box, 'Hola')
    await click(screen.getByRole('button', { name: 'Enviar mensaje' }))
    expect(await findByText(/Esta solicitud se cerró/)).toBeInTheDocument()
    expect(box).toHaveValue('Hola')
  })
})
