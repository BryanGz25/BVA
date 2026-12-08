import { Component, signal } from '@angular/core'
import { describe, expect, it } from 'vitest'
import { LegalDocument } from './legal-document'
import { legal } from '../../content/es'
import type { PublishedLegal } from '../../services/legalService'
import { flush } from '../../test/hook'
import { render, routeTo, screen } from '../../test/render'

@Component({
  selector: 'bva-test-host',
  imports: [LegalDocument],
  template: `
    <bva-legal-document title="Términos" [doc]="doc" [published]="published()" afterSectionId="cualquiera">
      <ng-template #after><p>Tabla de almacenamiento</p></ng-template>
    </bva-legal-document>
  `,
})
class Host {
  doc = legal.terms
  published = signal<PublishedLegal | null>(null)
}

describe('documento legal', () => {
  it('sin versión publicada muestra el texto fijo con su resumen e índice', async () => {
    await routeTo('/')
    await render(Host)
    expect(screen.getByText(legal.updatedAt)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: legal.terms.summaryTitle })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: legal.terms.sections[0]!.title })).toBeInTheDocument()
  })

  it('con versión publicada muestra esa: versión, fecha y su texto, y lo de después', async () => {
    await routeTo('/')
    const fixture = await render(Host)
    fixture.componentInstance.published.set({
      document: 'terminos',
      version: '2026-12-15',
      title: 'Términos de BVA',
      body: 'Primer párrafo.\n\nSegundo párrafo.',
      publishedAt: '2026-12-15T18:00:00Z',
    })
    await flush()
    expect(screen.getByText(/Versión 2026-12-15, vigente desde el 15 de diciembre de 2026/)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Términos de BVA' })).toBeInTheDocument()
    expect(screen.getByText('Primer párrafo.')).toBeInTheDocument()
    expect(screen.getByText('Segundo párrafo.')).toBeInTheDocument()
    expect(screen.getByText('Tabla de almacenamiento')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: legal.terms.summaryTitle })).toBeNull()
  })
})
