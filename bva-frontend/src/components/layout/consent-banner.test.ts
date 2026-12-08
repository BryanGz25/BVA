import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { TestBed } from '@angular/core/testing'
import { ConsentBanner } from './consent-banner'
import { PATHS } from '../../routing/paths'
import type { AnalyticsConfig } from '../../services/analyticsService'
import { click, render, routeTo, screen } from '../../test/render'

const CONFIG: AnalyticsConfig = { provider: 'plausible', id: 'bva.cr' }
const script = () => document.getElementById('bva-analitica')

async function show(config: AnalyticsConfig | null, path: string = PATHS.home) {
  await routeTo(path)
  return render(ConsentBanner, { config })
}

describe('consentimiento de analítica', () => {
  beforeEach(() => window.localStorage.clear())
  afterEach(() => script()?.remove())

  it('sin proveedor configurado no muestra nada', async () => {
    await show(null)
    expect(screen.queryByRole('region')).not.toBeInTheDocument()
    expect(script()).toBeNull()
  })

  it('no carga nada hasta que la persona acepta', async () => {
    await show(CONFIG)
    expect(script()).toBeNull()
    await click(screen.getByRole('button', { name: 'Aceptar analítica' }))
    expect(script()).toHaveAttribute('data-domain', 'bva.cr')
    expect(screen.queryByRole('region')).not.toBeInTheDocument()
  })

  it('si la rechaza, no la carga ni vuelve a preguntar', async () => {
    const first = await show(CONFIG)
    await click(screen.getByRole('button', { name: 'Solo lo necesario' }))
    first.destroy()
    TestBed.resetTestingModule()
    document.body.replaceChildren()
    await show(CONFIG)
    expect(screen.queryByRole('region')).not.toBeInTheDocument()
    expect(script()).toBeNull()
  })

  it('no empieza en las áreas privadas', async () => {
    window.localStorage.setItem('bva:analitica', 'si')
    await show(CONFIG, PATHS.panel)
    expect(script()).toBeNull()
  })
})
