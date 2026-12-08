import { afterEach, describe, expect, it, vi } from 'vitest'
import { LiveLegal } from '../components/admin/live-legal'
import { adminLive } from '../content/es'
import { click, findByDisplayValue, findByLabelText, render, screen, type, waitFor } from '../test/render'

const text = adminLive.legal
const current = { document: 'terminos', version: '1', title: 'Términos', body: 'Texto vigente', publishedAt: '2026-12-01T12:00:00Z' }

function server() {
  const fetcher = vi.fn(async (url: string, init?: RequestInit) => {
    if (init?.method === 'PUT') return new Response('{}', { status: 201 })
    if (url.endsWith('/admin/legal')) return new Response(JSON.stringify({ items: [current] }))
    if (url.includes('/public/legal/terminos?')) return new Response(JSON.stringify(current))
    return new Response('{}', { status: 404 })
  })
  vi.stubGlobal('fetch', fetcher)
  return fetcher
}
const puts = (fetcher: ReturnType<typeof server>) => fetcher.mock.calls.filter(([, init]) => init?.method === 'PUT')

describe('textos legales en el panel', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('parte del texto vigente y publica solo tras confirmar', async () => {
    const fetcher = server()
    await render(LiveLegal)
    expect(await findByDisplayValue('Texto vigente')).toBeInTheDocument()
    await type(screen.getByLabelText(text.version), '2')
    await click(screen.getByRole('button', { name: text.publish }))
    expect(puts(fetcher)).toHaveLength(0)
    await click(screen.getByRole('button', { name: text.yes }))
    await waitFor(() => expect(puts(fetcher)).toHaveLength(1))
    expect(puts(fetcher)[0]![0]).toContain('/admin/legal/terminos')
    expect(JSON.parse(String(puts(fetcher)[0]![1]!.body))).toEqual({ version: '2', title: 'Términos', body: 'Texto vigente' })
  })

  it('un documento sin publicar abre el formulario vacío', async () => {
    server()
    await render(LiveLegal)
    await findByDisplayValue('Texto vigente')
    await click(screen.getByRole('button', { name: text.documents.cookies }))
    await waitFor(() => expect(screen.queryByDisplayValue('Texto vigente')).not.toBeInTheDocument())
    expect(await findByLabelText(text.version)).toHaveValue('')
  })
})
