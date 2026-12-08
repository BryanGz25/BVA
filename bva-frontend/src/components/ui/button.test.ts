import { Component } from '@angular/core'
import { describe, expect, it } from 'vitest'
import { Button } from './button'
import { render, routeTo, screen } from '../../test/render'

@Component({
  selector: 'bva-test-host',
  imports: [Button],
  template: `
    <bva-button>Enviar</bva-button>
    <bva-button to="/contacto">Contacto</bva-button>
    <bva-button href="https://wa.me/506">WhatsApp</bva-button>
  `,
})
class Host {}

describe('Button', () => {
  it('es un <button>, un enlace interno o un enlace externo seguro según su destino', async () => {
    await routeTo('/')
    await render(Host)
    expect(screen.getByRole('button', { name: 'Enviar' })).toHaveAttribute('type', 'button')
    expect(screen.getByRole('link', { name: 'Contacto' })).toHaveAttribute('href', '/contacto')
    const external = screen.getByRole('link', { name: 'WhatsApp' })
    expect(external).toHaveAttribute('target', '_blank')
    expect(external).toHaveAttribute('rel', 'noopener noreferrer')
  })
})
