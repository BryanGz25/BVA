import { beforeEach, describe, expect, it } from 'vitest'
import { AgentDemo } from './agent-demo'
import { agentDemo, agents } from '../../content/es'
import { PATHS } from '../../routing/paths'
import { click, findByText, render, routeTo, screen } from '../../test/render'
import { markSession } from '../../utils/sessionStore'
import { AGENT_OFFERS } from '../../config/agents'
import { TRYABLE_AGENTS } from '../../config/agentDemos'

describe('vista previa de agentes', () => {
  beforeEach(async () => {
    window.localStorage.clear()
    await routeTo(PATHS.agents)
  })

  it('reproduce lo que hace el agente con el negocio de ejemplo, sin IA', async () => {
    await render(AgentDemo, { agent: 'atencion' })
    expect(screen.getByText(agentDemo.simulated)).toBeInTheDocument()
    expect(screen.getAllByText('Clínica Vida Plena').length).toBeGreaterThan(0)
    expect(await findByText(agentDemo.status.ok)).toBeInTheDocument()
    expect(screen.getByText('buscar_catalogo')).toBeInTheDocument()
  })

  it('cambia de negocio y enlaza a su página completa en la galería', async () => {
    await render(AgentDemo, { agent: 'atencion' })
    await click(screen.getByRole('button', { name: 'Taller o servicio técnico' }))
    const link = screen.getByRole('link', { name: new RegExp(agentDemo.seeSite) })
    expect(link.getAttribute('href')).toContain('ver=taller-agenda')
  })

  it('sin cuenta invita a registrarse para probarlo de verdad', async () => {
    await render(AgentDemo, { agent: 'citas' })
    expect(screen.getByRole('link', { name: agentDemo.try.register })).toHaveAttribute('href', PATHS.register)
    expect(screen.queryByRole('link', { name: agentDemo.try.panel })).not.toBeInTheDocument()
  })

  it('con sesión del panel lleva directo al agente listo para probar', async () => {
    markSession('panel')
    await render(AgentDemo, { agent: 'cobros' })
    expect(screen.getByText(agentDemo.try.readyTitle)).toBeInTheDocument()
    const href = screen.getByRole('link', { name: agentDemo.try.panel }).getAttribute('href') ?? ''
    expect(href).toContain('tab=agentes')
    expect(href).toContain('agente=cobros')
  })

  it('marca como listos para probar solo los 6 agentes elegidos', async () => {
    const { AgentCard } = await import('./agent-card')
    for (const offer of AGENT_OFFERS) {
      const fixture = await render(AgentCard, { agent: offer })
      const badge = (fixture.nativeElement as HTMLElement).textContent?.includes(agentDemo.ready) ?? false
      expect(badge, offer.id).toBe(TRYABLE_AGENTS.includes(offer.id))
      fixture.destroy()
    }
  })
})

describe('«Ver cómo funciona» de un agente', () => {
  beforeEach(async () => {
    window.localStorage.clear()
    await routeTo(PATHS.agents)
  })

  it('abre la vista previa de ese agente, con la página de ejemplo y el ejemplo a elegir', async () => {
    const { AgentDemoDialog } = await import('./agent-demo-dialog')
    await render(AgentDemoDialog, { agent: 'cobros' })
    expect(screen.getByText(agents.items.cobros.name)).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: agentDemo.agentLabel, hidden: true })).not.toBeInTheDocument()
    expect(screen.getByRole('group', { name: agentDemo.businessLabel, hidden: true })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Taller Hermanos Mora', hidden: true })).toBeInTheDocument()
    expect(await findByText(agentDemo.status.revisar)).toBeInTheDocument()
  })
})
