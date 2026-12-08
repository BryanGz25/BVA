import { beforeEach, describe, expect, it } from 'vitest'
import { PageChooser } from './page-chooser'
import { ModularPlanBuilder } from '../modularPlan/modular-plan-builder'
import { BlankPreviewBuilder } from '../blankPreview/blank-preview-builder'
import { PATHS } from '../../routing/paths'
import { click, findByRole, renderRoutes, screen } from '../../test/render'

const routes = [
  { path: PATHS.services.slice(1), component: PageChooser },
  { path: PATHS.modularPlan.slice(1), component: ModularPlanBuilder },
  { path: PATHS.blankPreview.slice(1), component: BlankPreviewBuilder },
]
const need = (name: RegExp) => click(screen.getByRole('checkbox', { name }))

describe('ayuda para elegir', () => {
  beforeEach(() => window.localStorage.clear())

  it('recomienda al instante y abre el plan modular con los módulos ya activos', async () => {
    await renderRoutes(routes, PATHS.services)
    expect(screen.getByText(/Marque al menos una opción/)).toBeInTheDocument()
    await need(/^Recibir citas/)
    await need(/Publicar promociones/)
    await click(screen.getByRole('radio', { name: 'Salón de belleza o spa' }))
    expect(screen.getByText('Página modular')).toBeInTheDocument()
    expect(screen.getByText('Citas y agenda')).toBeInTheDocument()

    await click(screen.getByRole('button', { name: /Armar mi plan con esto/ }))
    expect(await findByRole('heading', { name: 'Active lo que necesita' })).toBeInTheDocument()
    expect(await findByRole('switch', { name: 'Citas y agenda' })).toHaveAttribute('aria-checked', 'true')
    expect(await findByRole('switch', { name: 'Promociones y campañas' })).toHaveAttribute('aria-checked', 'true')
  })

  it('si solo quiere mostrar su negocio, lleva a la página blanca con la plantilla de su rubro', async () => {
    await renderRoutes(routes, PATHS.services)
    await need(/Mostrar mi negocio/)
    await click(screen.getByRole('radio', { name: 'Taller o servicio técnico' }))
    expect(screen.getByText('Página blanca Negocio')).toBeInTheDocument()
    await click(screen.getByRole('button', { name: /Ver cómo quedaría mi página/ }))
    expect(await findByRole('heading', { name: 'Su marca' })).toBeInTheDocument()
    expect(screen.getByLabelText('Nombre del negocio')).toHaveValue('Taller Hermanos Mora')
  })
})
