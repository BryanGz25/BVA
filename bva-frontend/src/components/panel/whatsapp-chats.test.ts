import { afterEach, expect, it, vi } from 'vitest'
import { within } from '@testing-library/dom'
import { WhatsappChats } from './whatsapp-chats'
import { panel } from '../../content/es'
import { click, findByLabelText, findByRole, findByText, render, screen, type, waitFor } from '../../test/render'

const text = panel.whatsapp.chats
const CHAT = '50688887777@c.us'

afterEach(() => vi.unstubAllGlobals())

it('muestra los chats, abre la conversación y responde desde el panel', async () => {
  let paused = false
  const messages = [
    { id: '1', direction: 'in', sender: 'customer', text: '¿Precio de la página?', status: 'sent', handled: false, at: '2026-12-08T17:00:00Z' },
    { id: '2', direction: 'out', sender: 'bot', text: 'La Básica cuesta ₡50 700.', status: 'sent', handled: false, at: '2026-12-08T17:00:30Z' },
    { id: '3', direction: 'in', sender: 'customer', text: 'Le mando una foto', status: 'review', handled: false, at: '2026-12-08T17:01:00Z' },
  ]
  const fetchMock = vi.fn(async (url: string, init: RequestInit = {}) => {
    if (init.method === 'POST') {
      paused = true
      messages.push({ id: '4', direction: 'out', sender: 'person', text: JSON.parse(String(init.body)).text, status: 'sent', handled: false, at: '2026-12-08T17:02:00Z' })
    }
    if (init.method === 'PATCH') paused = JSON.parse(String(init.body)).botPaused
    if (url.endsWith('/waha/chats')) {
      return Response.json({ chats: [{ chatId: CHAT, name: 'Ana Pérez', last: { text: 'Le mando una foto', direction: 'in', sender: 'customer', at: '2026-12-08T17:01:00Z' }, toAttend: 1, botPaused: paused }] })
    }
    return Response.json({ botPaused: paused, messages, more: false }, { status: init.method === 'POST' ? 201 : 200 })
  })
  vi.stubGlobal('fetch', fetchMock)
  await render(WhatsappChats)

  await click(await findByRole('button', { name: /Ana Pérez/ }))
  const thread = await findByLabelText(text.thread('Ana Pérez'))
  await waitFor(() => expect(within(thread).getByText('La Básica cuesta ₡50 700.')).toBeInTheDocument())
  expect(within(thread).getByText(text.senders.bot)).toBeInTheDocument()
  expect(within(thread).getByText(panel.whatsapp.bot.review)).toBeInTheDocument()
  expect(screen.getByText('+50688887777')).toBeInTheDocument()

  const box = screen.getByLabelText(text.placeholder)
  await type(box, 'Ya la vi, gracias.')
  await click(screen.getByRole('button', { name: text.send }))
  expect(await findByText(text.sent)).toBeInTheDocument()
  const post = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST')!
  expect(post[0]).toContain(`/waha/chats/${encodeURIComponent(CHAT)}/messages`)
  expect(JSON.parse(String(post[1]?.body))).toEqual({ text: 'Ya la vi, gracias.' })
  await waitFor(() => expect(box).toHaveValue(''))
  await waitFor(() => expect(within(thread).getByText('Ya la vi, gracias.')).toBeInTheDocument())
  expect(screen.getByText(text.pausedHelp)).toBeInTheDocument()

  await click(screen.getByRole('button', { name: text.resume }))
  expect(await findByText(text.resumed)).toBeInTheDocument()
  await waitFor(() => expect(screen.queryByText(text.pausedHelp)).not.toBeInTheDocument())
})

it('sin chats explica cuándo aparecen', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ chats: [] })))
  await render(WhatsappChats)
  expect(await findByText(text.empty)).toBeInTheDocument()
})

it('filtra lo que necesita una persona y deja usar el borrador de la IA', async () => {
  const waiting = '50688886666@c.us'
  const answered = '50688885555@c.us'
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    if (url.endsWith('/waha/chats')) {
      return Response.json({ chats: [
        { chatId: waiting, name: 'Luis Mora', last: { text: 'Me cobraron dos veces', direction: 'in', sender: 'customer', at: '2026-12-11T10:00:00Z' }, toAttend: 1, botPaused: true, intent: 'queja' },
        { chatId: answered, name: 'Ana Rojas', last: { text: 'Abrimos a las 8.', direction: 'out', sender: 'bot', at: '2026-12-11T09:00:00Z' }, toAttend: 0, botPaused: false, intent: 'consulta' },
      ] })
    }
    return Response.json({ botPaused: true, more: false, messages: [
      { id: '1', direction: 'in', sender: 'customer', text: 'Me cobraron dos veces', status: 'review', handled: false, at: '2026-12-11T10:00:00Z', intent: 'queja', note: 'Reclamo por cobro doble', suggestion: 'Lamentamos lo sucedido, lo revisamos hoy.' },
    ] })
  }))
  await render(WhatsappChats)

  expect(await findByText(text.intents.queja)).toBeInTheDocument()
  const filters = screen.getByRole('group', { name: text.filtersLabel })
  await click(within(filters).getByRole('button', { name: new RegExp(text.filters.person) }))
  await waitFor(() => expect(screen.queryByRole('button', { name: /Ana Rojas/ })).not.toBeInTheDocument())
  await click(within(filters).getByRole('button', { name: new RegExp(text.filters.ai) }))
  await waitFor(() => expect(screen.queryByRole('button', { name: /Luis Mora/ })).not.toBeInTheDocument())
  await click(within(filters).getByRole('button', { name: new RegExp(text.filters.all) }))

  await click(await findByRole('button', { name: /Luis Mora/ }))
  expect(await findByText('Reclamo por cobro doble')).toBeInTheDocument()
  await click(screen.getByRole('button', { name: text.useSuggestion }))
  expect(screen.getByLabelText(text.placeholder)).toHaveValue('Lamentamos lo sucedido, lo revisamos hoy.')
})
