import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ContactForm from './ContactForm'
import { PATHS } from '../../routing/paths'

const purchase = { prefill: { message: 'Plan modular: Citas y Reservas.', business: 'Café', offering: 'modular' } }

function renderForm(state?: unknown) {
  render(
    <MemoryRouter initialEntries={[{ pathname: PATHS.contact, state }]}>
      <ContactForm />
    </MemoryRouter>,
  )
}

function fillRequired() {
  fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Ana Rojas' } })
  fireEvent.change(screen.getByLabelText('Correo'), { target: { value: 'ana@correo.cr' } })
  fireEvent.click(screen.getByRole('checkbox', { name: /Acepto que BVA/ }))
}

afterEach(() => vi.unstubAllGlobals())

describe('formulario de contacto y contratación', () => {
  it('un contacto simple no pide términos', () => {
    renderForm()
    expect(screen.queryByRole('checkbox', { name: /términos y condiciones/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Enviar solicitud' })).toBeInTheDocument()
  })

  it('al venir de armar una página explica el paso y exige aceptar los términos', () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    renderForm(purchase)
    expect(screen.getByText('Solicitud de página modular')).toBeInTheDocument()
    expect(screen.getByLabelText(/¿Qué le gustaría automatizar\?/)).toHaveValue('Plan modular: Citas y Reservas.')
    fillRequired()
    fireEvent.click(screen.getByRole('button', { name: 'Enviar mi solicitud' }))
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
    renderForm(purchase)
    fillRequired()
    fireEvent.click(screen.getByRole('checkbox', { name: /términos y condiciones/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Enviar mi solicitud' }))

    expect(await screen.findByText('BVA-7-ABCD2345')).toBeInTheDocument()
    const [url, init] = fetchMock.mock.calls.find(([u]) => /\/requests$/.test(String(u))) as unknown as [string, RequestInit]
    expect(url).toMatch(/\/requests$/)
    const body = JSON.parse(String(init.body))
    expect(body).toMatchObject({ intent: 'purchase', offering: 'modular', consent: true, termsAccepted: true })
    expect(body.termsVersion).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(body.privacyVersion).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('si la API falla, lo dice y ofrece el correo', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('sin red')))
    renderForm()
    fillRequired()
    fireEvent.change(screen.getByLabelText(/¿Qué le gustaría automatizar\?/), { target: { value: 'Quiero automatizar mis citas' } })
    fireEvent.click(screen.getByRole('button', { name: 'Enviar solicitud' }))
    await waitFor(() => expect(screen.getByText(/No se pudo enviar/)).toBeInTheDocument())
  })
})
