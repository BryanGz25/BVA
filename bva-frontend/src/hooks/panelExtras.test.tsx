import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import PanelAgents from '../components/panel/PanelAgents'
import { usePanelTokens } from './usePanelTokens'
import { useRequestFollowUp } from './useRequestFollowUp'
import { panelRights, tokenState } from '../utils/tenantPanel'
import type { TenantRole } from '../services/tenantPanelService'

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

function renderAgents(role: TenantRole, licensed = true) {
  const calls = stub({
    'GET /agents': () => json({ agents: [{ ...agent, licensed, canRun: licensed }], configured: true }),
    'GET /agent-runs?limit=20': () => json({ runs: [role === 'viewer' ? { ...run, output: undefined } : run] }),
    'GET /agent-tokens': () => json({ agentTokens: [] }),
    'POST /agent-runs/5/approve': () => json({ run: { ...run, approvedBy: '1', approvedAt: '2026-11-30T13:00:00Z' } }),
  })
  render(
    <MemoryRouter>
      <PanelAgents role={role} modules={['ai_agents']} company="Sonría" />
    </MemoryRouter>,
  )
  return calls
}

describe('agentes en el panel de la empresa', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('el dueño ve el resultado y aprueba lo pendiente', async () => {
    const calls = renderAgents('owner')
    fireEvent.click(await screen.findByRole('button', { name: 'Ver resultado' }))
    expect(screen.getByText(/"total": 100/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Aprobar' }))
    expect(await screen.findByText(/✓ Aprobada/)).toBeInTheDocument()
    expect(calls).toContain('POST /agent-runs/5/approve')
    expect(screen.queryByRole('button', { name: 'Aprobar' })).not.toBeInTheDocument()
  })

  it('el visor no ve resultados, no aprueba y no pide los tokens', async () => {
    const calls = renderAgents('viewer')
    expect(await screen.findByText('Revise el total')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Ver resultado' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Aprobar' })).not.toBeInTheDocument()
    expect(calls).not.toContain('GET /agent-tokens')
  })

  it('con el módulo activo y sin licencias explica que debe contactar a BVA', async () => {
    renderAgents('agent', false)
    expect(await screen.findByText(/Su módulo de agentes de IA está activo/)).toBeInTheDocument()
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
    const { result } = renderHook(() => usePanelTokens())
    await act(() => result.current.create())
    expect(result.current.state.status).toBe('error')
    expect(calls).not.toContain('POST /agent-tokens')

    act(() => {
      result.current.change('name', 'n8n')
      result.current.toggleAgent('facturas')
    })
    await act(() => result.current.create())
    expect(result.current.secret).toBe('bva_agt_secreto')
    expect(result.current.form.name).toBe('')
    act(() => result.current.dismiss())
    expect(result.current.secret).toBeNull()
  })

  it('calcula el estado del token y los permisos por rol', () => {
    const later = new Date(Date.now() + 1000).toISOString()
    expect(tokenState({ revokedAt: null, expiresAt: later })).toBe('active')
    expect(tokenState({ revokedAt: later, expiresAt: later })).toBe('revoked')
    expect(tokenState({ revokedAt: null, expiresAt: '2020-01-01' })).toBe('expired')
    expect(panelRights('admin')).toEqual({ approve: true, tokens: true, seeOutput: true })
    expect(panelRights('agent')).toEqual({ approve: false, tokens: false, seeOutput: true })
    expect(panelRights('viewer').seeOutput).toBe(false)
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
    const { result } = renderHook(() => useRequestFollowUp(3, onStatus))
    await waitFor(() => expect(result.current.followUp).not.toBeNull())
    await act(() => result.current.update({ status: 'won' }))
    expect(onStatus).toHaveBeenCalledWith('3', 'won')
    act(() => result.current.setNote('Llamar'))
    await act(() => result.current.addNote())
    expect(result.current.followUp?.notes).toHaveLength(1)
    expect(result.current.note).toBe('')
  })
})
