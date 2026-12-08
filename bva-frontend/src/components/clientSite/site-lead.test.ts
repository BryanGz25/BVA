import { describe, expect, it, vi } from 'vitest'
import { SiteLead } from './site-lead'
import { SITE_STYLES } from './siteStyles'
import { siteFromPublic, sectionsFor } from '../../utils/siteModel'
import type { SiteDemo } from '../../hooks/useSiteDemo'
import { click, findByText, render, screen, type, waitFor } from '../../test/render'

const demo = { openLegal: vi.fn() } as unknown as SiteDemo

async function fill() {
  await type(screen.getByLabelText('Su nombre'), 'Laura Méndez')
  await type(screen.getByLabelText('Su correo'), 'laura@correo.cr')
  await type(screen.getByLabelText('¿En qué le podemos ayudar?'), '¿Tienen campo para el sábado?')
}

describe('formulario del sitio del cliente', () => {
  it('sin consentimiento no envía, y en la vista previa nunca sale nada', async () => {
    await render(SiteLead, { style: SITE_STYLES.moderno, demo, businessName: 'Hotel Selva Verde' })
    await fill()
    await click(screen.getByRole('button', { name: 'Quiero que me contacten' }))
    expect(screen.getByRole('alert')).toHaveTextContent(/Marque la casilla/)
    await click(screen.getByRole('checkbox'))
    await click(screen.getByRole('button', { name: 'Quiero que me contacten' }))
    expect(await findByText('¡Gracias! Le contactaremos muy pronto.')).toBeInTheDocument()
  })

  it('en el sitio real envía a la empresa y muestra el código', async () => {
    const send = vi.fn().mockResolvedValue({ trackingCode: 'BVA-9-ABCD2345' })
    await render(SiteLead, { style: SITE_STYLES.moderno, demo, businessName: 'Hotel Selva Verde', send })
    await fill()
    await click(screen.getByRole('checkbox'))
    await click(screen.getByRole('button', { name: 'Quiero que me contacten' }))
    await waitFor(() => expect(send).toHaveBeenCalledWith(expect.objectContaining({ name: 'Laura Méndez', email: 'laura@correo.cr', consent: true })))
    expect(await findByText(/BVA-9-ABCD2345/)).toBeInTheDocument()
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
    expect(sectionsFor(sinPromo)).not.toContain('promo')
  })
})
