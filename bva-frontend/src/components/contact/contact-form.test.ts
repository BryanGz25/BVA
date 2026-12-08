import { afterEach, describe, expect, it, vi } from 'vitest'
import { ContactForm } from './contact-form'
import { PATHS } from '../../routing/paths'
import { click, findByText, render, routeTo, screen, type, waitFor } from '../../test/render'

const purchase = { prefill: { message: 'Plan modular: Citas y Reservas.', business: 'Café', offering: 'modular' } }

async function show(state?: Record<string, unknown>) {
  await routeTo(PATHS.contact, state)
  await render(ContactForm)
}

async function fillRequired() {
  await type(screen.getByLabelText('Nombre'), 'Ana Rojas')
  await type(screen.getByLabelText('Correo'), 'ana@correo.cr')
  await click(screen.getByRole('checkbox', { name: /Acepto que BVA/ }))
}

afterEach(() => vi.unstubAllGlobals())

describe('formulario de contacto y contratación', () => {
  it('un contacto simple no pide términos', async () => {
    await show()
    expect(screen.queryByRole('checkbox', { name: /términos y condiciones/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Enviar solicitud' })).toBeInTheDocument()
  })

  it('al venir de armar una página explica el paso y exige aceptar los términos', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    await show(purchase)
    expect(screen.getByText('Solicitud de página modular')).toBeInTheDocument()
    expect(screen.getByLabelText(/¿Qué le gustaría automatizar\?/)).toHaveValue('Plan modular: Citas y Reservas.')
    await fillRequired()
    await click(screen.getByRole('button', { name: 'Enviar mi solicitud' }))
    expect(screen.getByText(/lea y acepte los términos/)).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('envía la compra a la API con las versiones legales y muestra el código de seguimiento', async () => {
    // Como la API: los textos legales no están publicados (404) y la solicitud devuelve su código.
    const fetchMock = vi.fn((url: string) =>
      Promise.resolve(
        String(url).includes('/public/legal/')
          ? new Response(JSON.stringify({ error: 'Documento no publicado' }), { status: 404 })
          : new Response(JSON.stringify({ ok: true, trackingCode: 'BVA-7-ABCD2345' }), { status: 201 }),
      ),
    )
    vi.stubGlobal('fetch', fetchMock)
    await show(purchase)
    await fillRequired()
    await click(screen.getByRole('checkbox', { name: /términos y condiciones/ }))
    await click(screen.getByRole('button', { name: 'Enviar mi solicitud' }))

    expect(await findByText('BVA-7-ABCD2345')).toBeInTheDocument()
    const [url, init] = fetchMock.mock.calls.find(([u]) => /\/requests$/.test(String(u))) as unknown as [string, RequestInit]
    expect(url).toMatch(/\/requests$/)
    const body = JSON.parse(String(init.body))
    expect(body).toMatchObject({ intent: 'purchase', offering: 'modular', consent: true, termsAccepted: true })
    expect(body.termsVersion).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(body.privacyVersion).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('si la API falla, lo dice y ofrece el correo', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('sin red')))
    await show()
    await fillRequired()
    await type(screen.getByLabelText(/¿Qué le gustaría automatizar\?/), 'Quiero automatizar mis citas')
    await click(screen.getByRole('button', { name: 'Enviar solicitud' }))
    await waitFor(() => expect(screen.getByText(/No se pudo enviar/)).toBeInTheDocument())
  })
})
