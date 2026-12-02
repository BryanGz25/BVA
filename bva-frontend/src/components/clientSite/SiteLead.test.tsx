import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import SiteLead from './SiteLead'
import { SITE_STYLES } from './siteStyles'
import { siteFromPublic, sectionsFor } from '../../utils/siteModel'
import type { SiteDemo } from '../../hooks/useSiteDemo'

const demo = { openLegal: vi.fn() } as unknown as SiteDemo

function fill() {
  fireEvent.change(screen.getByLabelText('Su nombre'), { target: { name: 'name', value: 'Laura Méndez' } })
  fireEvent.change(screen.getByLabelText('Su correo'), { target: { name: 'email', value: 'laura@correo.cr' } })
  fireEvent.change(screen.getByLabelText('¿En qué le podemos ayudar?'), { target: { name: 'message', value: '¿Tienen campo para el sábado?' } })
}

describe('formulario del sitio del cliente', () => {
  it('sin consentimiento no envía, y en la vista previa nunca sale nada', async () => {
    render(<SiteLead style={SITE_STYLES.moderno} demo={demo} businessName="Hotel Selva Verde" />)
    fill()
    fireEvent.click(screen.getByRole('button', { name: 'Quiero que me contacten' }))
    expect(screen.getByRole('alert')).toHaveTextContent(/Marque la casilla/)
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByRole('button', { name: 'Quiero que me contacten' }))
    expect(await screen.findByText('¡Gracias! Le contactaremos muy pronto.')).toBeInTheDocument()
  })

  it('en el sitio real envía a la empresa y muestra el código', async () => {
    const send = vi.fn().mockResolvedValue({ trackingCode: 'BVA-9-ABCD2345' })
    render(<SiteLead style={SITE_STYLES.moderno} demo={demo} businessName="Hotel Selva Verde" send={send} />)
    fill()
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByRole('button', { name: 'Quiero que me contacten' }))
    await waitFor(() => expect(send).toHaveBeenCalledWith(expect.objectContaining({ name: 'Laura Méndez', email: 'laura@correo.cr', consent: true })))
    expect(await screen.findByText(/BVA-9-ABCD2345/)).toBeInTheDocument()
  })
})

describe('página pública desde la API', () => {
  it('usa el rubro, el color, la promoción vigente y las secciones de sus módulos', () => {
    const site = siteFromPublic({
      name: 'Hotel Selva Verde',
      industry: 'tourism',
      primaryColor: '#0F766E',
      modules: ['crm', 'tourism', 'campaigns'],
      promotions: [{ title: '2x1 en noches de semana', description: 'Hasta diciembre' }],
    })
    expect(site.draft.name).toBe('Hotel Selva Verde')
    expect(site.extras.promo.title).toBe('2x1 en noches de semana')
    expect(sectionsFor(site)).toEqual(expect.arrayContaining(['promo', 'rooms', 'lead']))
    const blanca = siteFromPublic({ name: 'Soda', industry: 'other', primaryColor: '#000000', modules: [], promotions: [] })
    expect(blanca.kind).toBe('blanca')
    const sinPromo = siteFromPublic({ name: 'Hotel', industry: 'tourism', primaryColor: '#0F766E', modules: ['campaigns', 'crm'], promotions: [] })
    expect(sectionsFor(sinPromo)).not.toContain('promo') // nunca la promoción de ejemplo
  })
})
