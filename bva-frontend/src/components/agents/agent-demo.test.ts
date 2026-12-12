import { beforeEach, describe, expect, it } from 'vitest'
import { AgentDemo } from './agent-demo'
import { agentDemo, agents } from '../../content/es'
import { PATHS } from '../../routing/paths'
import { click, findByText, render, routeTo, screen } from '../../test/render'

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
