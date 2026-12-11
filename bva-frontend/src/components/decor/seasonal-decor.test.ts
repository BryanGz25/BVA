import { Component, signal } from '@angular/core'
import { describe, expect, it } from 'vitest'
import { SeasonalDecor } from './seasonal-decor'
import { DecorPicker } from './decor-picker'
import { click, render, screen } from '../../test/render'
import type { DecorMode, Season } from '../../utils/seasons'

@Component({
  selector: 'bva-test-decor',
  imports: [SeasonalDecor],
  template: `<bva-seasonal-decor [season]="season()" placement="below-header" />`,
})
class DecorHost {
  readonly season = signal<Season | null>('patrias')
}

@Component({
  selector: 'bva-test-picker',
  imports: [DecorPicker],
  template: `<bva-decor-picker name="d" [value]="mode()" (changed)="mode.set($event)" />`,
})
class PickerHost {
  readonly mode = signal<DecorMode>('off')
}

describe('SeasonalDecor', () => {
  it('es solo adorno: oculta para lectores de pantalla, sin recibir clics y con la bandera', async () => {
    const fixture = await render(DecorHost)
    const container = fixture.nativeElement as HTMLElement
    const root = container.querySelector('[data-season="patrias"]')!
    expect(root).toHaveAttribute('aria-hidden', 'true')
    expect(root.className).toContain('pointer-events-none')
    expect(root.innerHTML).toContain('#CE1126')
    const particles = root.querySelectorAll('.animate-decor-fall')
    expect(particles).toHaveLength(12)
    expect([...particles].filter((p) => p.className.includes('max-sm:hidden'))).toHaveLength(6)
    expect(container.querySelector('bva-santa-flight')).toBeNull()
  })

  it('en Navidad pasa Santa con los renos y suelta seis regalos (tres en el celular)', async () => {
    const fixture = await render(DecorHost)
    fixture.componentInstance.season.set('navidad')
    fixture.detectChanges()
    const container = fixture.nativeElement as HTMLElement
    expect(container.querySelector('bva-santa-flight .animate-santa-fly')).not.toBeNull()
    const gifts = container.querySelectorAll('.animate-gift-drop')
    expect(gifts).toHaveLength(6)
    expect([...gifts].filter((g) => g.className.includes('max-sm:hidden'))).toHaveLength(3)
  })
})

describe('DecorPicker', () => {
  it('se elige una festividad y la vista previa la muestra', async () => {
    await render(PickerHost)
    expect(screen.getByText(/Hoy no se ve ninguna decoración/)).toBeInTheDocument()
    await click(screen.getByRole('radio', { name: /Navidad/ }))
    expect(screen.getByRole('radio', { name: /Navidad/ })).toBeChecked()
    expect(screen.queryByText(/Hoy no se ve ninguna decoración/)).not.toBeInTheDocument()
  })
})
