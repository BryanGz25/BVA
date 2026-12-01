import { describe, expect, it } from 'vitest'
import { creatableRoles, myDataFile, tabsFor } from './tenantPanel'

describe('panel de empresas por rol', () => {
  it('cada rol ve solo lo que puede usar', () => {
    expect(tabsFor('owner')).toEqual(['inicio', 'solicitudes', 'plan', 'modulos', 'agentes', 'equipo', 'privacidad'])
    expect(tabsFor('agent')).not.toContain('equipo')
    expect(tabsFor('viewer')).toEqual(['inicio', 'modulos', 'agentes', 'privacidad'])
  })

  it('solo el dueño crea otro dueño, y el agente no crea cuentas', () => {
    expect(creatableRoles('owner')).toContain('owner')
    expect(creatableRoles('admin')).not.toContain('owner')
    expect(creatableRoles('agent')).toEqual([])
  })

  it('el archivo de mis datos es JSON con la fecha', () => {
    const file = myDataFile({ user: { email: 'a@b.cr' } })
    expect(file.name).toMatch(/^mis-datos-bva-\d{4}-\d{2}-\d{2}\.json$/)
    expect(JSON.parse(file.content).user.email).toBe('a@b.cr')
  })
})
