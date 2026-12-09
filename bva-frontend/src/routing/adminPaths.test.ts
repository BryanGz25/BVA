import { describe, expect, it } from 'vitest'
import { adminUrl, parseAdminPath } from './paths'
import { showsScene, showsWhatsappButton } from '../config/routes'

describe('direcciones del panel de BVA', () => {
  it('arma y lee la sección, el id y el filtro', () => {
    expect(adminUrl('tenants', 7)).toBe('/admin/empresas/7')
    expect(adminUrl('payments', undefined, 'pending')).toBe('/admin/pagos?filtro=pending')
    expect(adminUrl('overview')).toBe('/admin')
    expect(parseAdminPath('/admin/empresas/7')).toEqual({ section: 'tenants', id: '7' })
    expect(parseAdminPath('/admin')).toEqual({ section: 'overview', id: undefined })
    expect(parseAdminPath('/admin/no-existe/3')).toEqual({ section: 'overview', id: undefined })
  })
  it('las subrutas del panel siguen sin fondo 3D ni botón de WhatsApp', () => {
    expect(showsScene('/admin/empresas/7')).toBe(false)
    expect(showsWhatsappButton('/admin/pagos')).toBe(false)
  })
})
