import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import SeasonalDecor from './SeasonalDecor'
import DecorPicker from './DecorPicker'
import type { DecorMode } from '../../utils/seasons'

describe('SeasonalDecor', () => {
  it('sin festividad no dibuja nada', () => {
    const { container } = render(<SeasonalDecor season={null} placement="strip" />)
    expect(container).toBeEmptyDOMElement()
  })

  it('es solo adorno: oculta para lectores de pantalla y sin recibir clics', () => {
    const { container } = render(<SeasonalDecor season="patrias" placement="below-header" />)
    const root = container.firstElementChild!
    expect(root).toHaveAttribute('aria-hidden', 'true')
    expect(root).toHaveAttribute('data-season', 'patrias')
    expect(root.className).toContain('pointer-events-none')
    // Banderines con los colores de la bandera y figuras que caen (la mitad se oculta en celular).
    expect(root.innerHTML).toContain('#CE1126')
    const particles = root.querySelectorAll('.animate-decor-fall')
    expect(particles.length).toBe(12)
    expect([...particles].filter((p) => p.className.includes('max-sm:hidden'))).toHaveLength(6)
  })
})

function Picker() {
  const [mode, setMode] = useState<DecorMode>('off')
  return <DecorPicker name="d" value={mode} onChange={setMode} />
}

describe('DecorPicker', () => {
  it('se elige una festividad y la vista previa la muestra', () => {
    render(<Picker />)
    expect(screen.getByText(/Hoy no se ve ninguna decoración/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('radio', { name: /Navidad/ }))
    expect(screen.getByRole('radio', { name: /Navidad/ })).toBeChecked()
    expect(screen.queryByText(/Hoy no se ve ninguna decoración/)).not.toBeInTheDocument()
  })
})
