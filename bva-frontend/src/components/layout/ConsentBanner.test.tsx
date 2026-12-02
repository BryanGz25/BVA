import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ConsentBanner from './ConsentBanner'
import { PATHS } from '../../routing/paths'
import type { AnalyticsConfig } from '../../services/analyticsService'

const CONFIG: AnalyticsConfig = { provider: 'plausible', id: 'bva.cr' }
const script = () => document.getElementById('bva-analitica')

const show = (config: AnalyticsConfig | null, path: string = PATHS.home) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <ConsentBanner config={config} />
    </MemoryRouter>,
  )

describe('consentimiento de analítica', () => {
  beforeEach(() => window.localStorage.clear())
  afterEach(() => script()?.remove())

  it('sin proveedor configurado no muestra nada', () => {
    show(null)
    expect(screen.queryByRole('region')).not.toBeInTheDocument()
    expect(script()).toBeNull()
  })

  it('no carga nada hasta que la persona acepta', () => {
    show(CONFIG)
    expect(script()).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Aceptar analítica' }))
    expect(script()).toHaveAttribute('data-domain', 'bva.cr')
    expect(screen.queryByRole('region')).not.toBeInTheDocument()
  })

  it('si la rechaza, no la carga ni vuelve a preguntar', () => {
    const { unmount } = show(CONFIG)
    fireEvent.click(screen.getByRole('button', { name: 'Solo lo necesario' }))
    unmount()
    show(CONFIG)
    expect(screen.queryByRole('region')).not.toBeInTheDocument()
    expect(script()).toBeNull()
  })

  it('no empieza en las áreas privadas', () => {
    window.localStorage.setItem('bva:analitica', 'si')
    show(CONFIG, PATHS.panel)
    expect(script()).toBeNull()
  })
})
