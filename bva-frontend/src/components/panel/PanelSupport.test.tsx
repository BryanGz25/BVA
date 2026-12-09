import { afterEach, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import PanelSupport from './PanelSupport'
import { panel } from '../../content/es'

const text = panel.support
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })
const ticket = { id: '5', number: '#000005', subject: 'Duda de factura', category: 'billing', priority: 'normal', status: 'pending', requesterName: 'Ana', lastMessageAt: '2026-12-09T10:00:00Z', createdAt: '2026-12-09T09:00:00Z', resolvedAt: null }

afterEach(() => vi.unstubAllGlobals())

it('abre un ticket, muestra la conversación y responde', async () => {
  const calls: { method: string; path: string; body: unknown }[] = []
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit = {}) => {
    const path = url.replace(/^.*\/api/, '')
    const method = init.method ?? 'GET'
    calls.push({ method, path, body: init.body ? JSON.parse(String(init.body)) : null })
    if (method === 'POST' && path === '/tenant/support/tickets') return json({ ticket: { ...ticket, id: '6', number: '#000006' } }, 201)
    if (path.startsWith('/tenant/support/tickets?')) return json({ items: [ticket], total: 1, page: 1, limit: 20 })
    if (path === '/tenant/support/tickets/5') {
      return json({ ticket, messages: [
        { id: '1', author: 'user', authorName: 'Ana', mine: true, body: '¿Cuándo vence?', createdAt: '2026-12-09T09:00:00Z' },
        { id: '2', author: 'admin', authorName: 'Luis', mine: false, body: 'El día 15.', createdAt: '2026-12-09T10:00:00Z' },
      ] })
    }
    return json({ ticket }, 201)
  }))
  render(<PanelSupport />)

  fireEvent.click(screen.getByRole('button', { name: text.send }))
  expect(await screen.findByText(text.required)).toBeInTheDocument()
  fireEvent.change(screen.getByLabelText(text.subject), { target: { value: 'No llegan correos' } })
  fireEvent.change(screen.getByLabelText(text.category), { target: { value: 'technical' } })
  fireEvent.change(screen.getByLabelText(text.body), { target: { value: 'Desde ayer.' } })
  fireEvent.click(screen.getByRole('button', { name: text.send }))
  expect(await screen.findByText(text.sent('#000006'))).toBeInTheDocument()
  expect(calls).toContainEqual({ method: 'POST', path: '/tenant/support/tickets', body: { subject: 'No llegan correos', category: 'technical', priority: 'normal', body: 'Desde ayer.' } })

  fireEvent.click(await screen.findByRole('button', { name: `${text.show} #000005` }))
  expect(await screen.findByText('El día 15.')).toBeInTheDocument()
  expect(screen.getByText(text.you)).toBeInTheDocument()
  expect(screen.getByText(`${text.bva} · Luis`)).toBeInTheDocument()
  fireEvent.change(screen.getByLabelText(text.replyLabel), { target: { value: 'Gracias' } })
  fireEvent.click(screen.getByRole('button', { name: text.sendReply }))
  expect(await screen.findByText(text.replied)).toBeInTheDocument()
  await waitFor(() => expect(calls).toContainEqual({ method: 'POST', path: '/tenant/support/tickets/5/messages', body: { body: 'Gracias' } }))
})
