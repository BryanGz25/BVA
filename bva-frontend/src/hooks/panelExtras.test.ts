import { afterEach, describe, expect, it, vi } from 'vitest'
import { PanelAgents } from '../components/panel/panel-agents'
import { usePanelTokens } from './usePanelTokens'
import { useRequestFollowUp } from './useRequestFollowUp'
import { panelRights, tokenState } from '../utils/tenantPanel'
import type { TenantRole } from '../services/tenantPanelService'
import { act, renderHook, waitFor as hookWait } from '../test/hook'
import { click, findByRole, findByText, render, routeTo, screen } from '../test/render'

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })
const agent = { code: 'facturas', slug: 'invoices', name: 'Facturas', area: 'contable', description: 'Lee facturas', inputExample: {}, licensed: true, canRun: true }
const run = { id: '5', agent: 'facturas', trigger: 'user', inputSummary: 'Factura 1', result: 'revisar', output: { total: 100 }, reviewReason: 'Revise el total', error: null, durationMs: 1, executedAt: '2026-11-30T12:00:00Z', approvedAt: null }

/** Servidor simulado; `routes` responde por «MÉTODO ruta». */
function stub(routes: Record<string, () => Response>) {
  const calls: string[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit = {}) => {
      const key = `${init.method ?? 'GET'} ${url.replace(/^.*\/api/, '')}`
      calls.push(key)
      return routes[key]?.() ?? json({ error: key }, 404)
    }),
  )
  return calls
}

async function renderAgents(role: TenantRole, licensed = true) {
  const calls = stub({
    'GET /agents': () => json({ agents: [{ ...agent, licensed, canRun: licensed }], configured: true }),
    'GET /agent-runs?limit=20': () => json({ runs: [role === 'viewer' ? { ...run, output: undefined } : run] }),
    'GET /agent-tokens': () => json({ agentTokens: [] }),
    'POST /agent-runs/5/approve': () => json({ run: { ...run, approvedBy: '1', approvedAt: '2026-11-30T13:00:00Z' } }),
  })
  await routeTo('/')
  await render(PanelAgents, { role, modules: ['ai_agents'], company: 'Sonría' })
  return calls
}

describe('agentes en el panel de la empresa', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('el dueño ve el resultado y aprueba lo pendiente', async () => {
    const calls = await renderAgents('owner')
    await click(await findByRole('button', { name: 'Ver resultado' }))
    // El resultado se ve legible (no como JSON): la etiqueta y la cifra con formato.
    expect(screen.getByText("Total")).toBeInTheDocument()
    expect(screen.getByText("Revise el total", { selector: "p" })).toBeInTheDocument()
    await click(screen.getByRole('button', { name: 'Aprobar' }))
    expect(await findByText(/✓ Aprobada/)).toBeInTheDocument()
    expect(calls).toContain('POST /agent-runs/5/approve')
    expect(screen.queryByRole('button', { name: 'Aprobar' })).not.toBeInTheDocument()
  })

  it('el visor no ve resultados, no aprueba y no pide los tokens', async () => {
    const calls = await renderAgents('viewer')
    expect(await findByText('Revise el total')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Ver resultado' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Aprobar' })).not.toBeInTheDocument()
    expect(calls).not.toContain('GET /agent-tokens')
  })

  it('desde la vista previa (?agente=) abre ese agente listo para ejecutar', async () => {
    stub({
      'GET /agents': () => json({ agents: [{ ...agent, form: [] }, { ...agent, code: 'cobros', slug: 'collections', name: 'Cobros', inputExample: { diasPorVencer: 5 } }], configured: true }),
      'GET /agent-runs?limit=20': () => json({ runs: [] }),
      'GET /agent-tokens': () => json({ agentTokens: [] }),
    })
    await routeTo('/panel?tab=agentes&agente=cobros')
    await render(PanelAgents, { role: 'agent', modules: ['ai_agents'], company: 'Sonría' })
    const close = await findByRole('button', { name: 'Cerrar' })
    expect(close.closest('li')?.id).toBe('agente-cobros')
    expect(close).toHaveAttribute('aria-expanded', 'true')
  })

  it('con el módulo activo y sin licencias explica que debe contactar a BVA', async () => {
    await renderAgents('agent', false)
    expect(await findByText(/Su módulo de agentes de IA está activo/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Contactar a BVA/ })).toBeInTheDocument()
  })
})

describe('tokens de agente', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('muestra el valor una sola vez y al descartarlo desaparece', async () => {
    const calls = stub({
      'GET /agent-tokens': () => json({ agentTokens: [] }),
      'POST /agent-tokens': () => json({ token: 'bva_agt_secreto', agentToken: {} }, 201),
    })
    const t = renderHook(() => usePanelTokens())
    await act(() => t.create())
    expect(t.state().status).toBe('error')
    expect(calls).not.toContain('POST /agent-tokens')

    t.change('name', 'n8n')
    t.toggleAgent('facturas')
    await act(() => t.create())
    expect(t.secret()).toBe('bva_agt_secreto')
    expect(t.form().name).toBe('')
    t.dismiss()
    expect(t.secret()).toBeNull()
  })

  it('calcula el estado del token y los permisos por rol', () => {
    const later = new Date(Date.now() + 1000).toISOString()
    expect(tokenState({ revokedAt: null, expiresAt: later })).toBe('active')
    expect(tokenState({ revokedAt: later, expiresAt: later })).toBe('revoked')
    expect(tokenState({ revokedAt: null, expiresAt: '2020-01-01' })).toBe('expired')
    expect(panelRights('admin')).toEqual({ approve: true, tokens: true, value: true, seeOutput: true })
    expect(panelRights('agent')).toEqual({ approve: false, tokens: false, value: false, seeOutput: true })
    expect(panelRights('viewer').seeOutput).toBe(false)
    // El valor del mes y el precio de las licencias: solo owner y admin (como el servidor).
    expect(panelRights('owner').value).toBe(true)
    expect(panelRights('viewer').value).toBe(false)
  })
})

describe('seguimiento de solicitudes', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('guarda el estado, avisa a la lista y agrega notas', async () => {
    const start = { request: { id: '3', status: 'new', assignedTo: null }, notes: [] }
    stub({
      'GET /tenant/requests/3': () => json(start),
      'GET /tenant/assignees': () => json({ items: [] }),
      'PATCH /tenant/requests/3': () => json({ ...start, request: { ...start.request, status: 'won' } }),
      'POST /tenant/requests/3/notes': () => json({ note: { id: '1', body: 'Llamar', author: 'Ana', createdAt: '2026-11-30T12:00:00Z' } }, 201),
    })
    const onStatus = vi.fn()
    const f = renderHook(() => useRequestFollowUp(() => 3, onStatus))
    await hookWait(() => expect(f.followUp()).not.toBeNull())
    await act(() => f.update({ status: 'won' }))
    expect(onStatus).toHaveBeenCalledWith('3', 'won')
    f.note.set('Llamar')
    await act(() => f.addNote())
    expect(f.followUp()?.notes).toHaveLength(1)
    expect(f.note()).toBe('')
  })
})
