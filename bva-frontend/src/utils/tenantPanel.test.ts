import { describe, expect, it } from 'vitest'
import { agentOfTab, canManageMember, creatableRoles, groupedTabs, myDataFile, tabsFor } from './tenantPanel'

describe('panel de empresas por rol', () => {
  it('cada rol ve solo lo que puede usar', () => {
    expect(tabsFor('owner')).toEqual(['inicio', 'solicitudes', 'plan', 'modulos', 'agentes', 'soporte', 'equipo', 'marca', 'perfil', 'privacidad'])
    expect(tabsFor('agent')).not.toContain('equipo')
    expect(tabsFor('agent')).not.toContain('modulos')
    expect(tabsFor('agent')).not.toContain('marca')
    expect(tabsFor('agent', ['campaigns'])).toContain('redes')
    expect(tabsFor('viewer', ['campaigns'])).not.toContain('redes')
    expect(tabsFor('viewer')).toEqual(['inicio', 'modulos', 'agentes', 'soporte', 'equipo', 'perfil', 'privacidad'])
  })

  it('solo el dueño crea otro dueño, y el agente no crea cuentas', () => {
    expect(creatableRoles('owner')).toContain('owner')
    expect(creatableRoles('admin')).not.toContain('owner')
    expect(creatableRoles('agent')).toEqual([])
  })

  it('un administrador no gestiona a un dueño y el auditor no gestiona a nadie', () => {
    expect(canManageMember('owner', 'owner')).toBe(true)
    expect(canManageMember('admin', 'owner')).toBe(false)
    expect(canManageMember('admin', 'agent')).toBe(true)
    expect(canManageMember('viewer', 'agent')).toBe(false)
  })

  it('el archivo de mis datos es JSON con la fecha', () => {
    const file = myDataFile({ user: { email: 'a@b.cr' } })
    expect(file.name).toMatch(/^mis-datos-bva-\d{4}-\d{2}-\d{2}\.json$/)
    expect(JSON.parse(file.content).user.email).toBe('a@b.cr')
  })
})

describe('menú del panel por grupos', () => {
  it('pone el día a día primero, luego lo contratado con BVA y al final la configuración', () => {
    const tabs = groupedTabs(['inicio', 'solicitudes', 'clientes', 'plan', 'modulos', 'agentes', 'equipo', 'perfil'])
    expect(tabs.map((t) => t.id)).toEqual(['inicio', 'solicitudes', 'clientes', 'plan', 'modulos', 'agentes', 'equipo', 'perfil'])
    expect(groupedTabs(['plan', 'redes', 'perfil']).map((t) => [t.id, t.group])).toEqual([['redes', 'negocio'], ['plan', 'cuenta'], ['perfil', 'ajustes']])
  })
})

describe('secciones de agentes de IA', () => {
  it('solo aparecen los agentes que la empresa compró, en su propio grupo', () => {
    expect(tabsFor('owner', ['ai_agents'])).not.toContain('ia-citas')
    const tabs = tabsFor('owner', ['ai_agents', 'appointments'], ['citas', 'cobros', 'seguimiento'])
    expect(tabs).toContain('ia-citas')
    expect(tabs).toContain('ia-cobros')
    expect(tabs.filter((t) => t.startsWith('ia-'))).toEqual(['ia-citas', 'ia-cobros'])
    const grouped = groupedTabs(tabs)
    expect(grouped.filter((t) => t.group === 'agentes').map((t) => t.id)).toEqual(['ia-citas', 'ia-cobros'])
    expect(grouped.findIndex((t) => t.group === 'agentes')).toBeGreaterThan(grouped.findIndex((t) => t.id === 'agenda'))
  })

  it('la pestaña dice qué agente es', () => {
    expect(agentOfTab('ia-cobros')).toBe('cobros')
    expect(agentOfTab('ia-seguimiento')).toBeNull()
    expect(agentOfTab('clientes')).toBeNull()
  })
})
