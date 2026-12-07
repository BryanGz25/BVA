import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import LegalDocument from './LegalDocument'
import { legal } from '../../content/es'

const renderDoc = (published?: Parameters<typeof LegalDocument>[0]['published'], after?: Parameters<typeof LegalDocument>[0]['after']) =>
  render(
    <MemoryRouter>
      <LegalDocument title="Términos" doc={legal.terms} published={published} after={after} />
    </MemoryRouter>,
  )

describe('documento legal', () => {
  it('sin versión publicada muestra el texto fijo con su resumen e índice', () => {
    renderDoc(null)
    expect(screen.getByText(legal.updatedAt)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: legal.terms.summaryTitle })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: legal.terms.sections[0]!.title })).toBeInTheDocument()
  })

  it('con versión publicada muestra esa: versión, fecha y su texto, y lo de después (tabla de cookies)', () => {
    renderDoc(
      { document: 'terminos', version: '2026-12-15', title: 'Términos de BVA', body: 'Primer párrafo.\n\nSegundo párrafo.', publishedAt: '2026-12-15T18:00:00Z' },
      { sectionId: 'cualquiera', node: <p>Tabla de almacenamiento</p> },
    )
    expect(screen.getByText(/Versión 2026-12-15, vigente desde el 15 de diciembre de 2026/)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Términos de BVA' })).toBeInTheDocument()
    expect(screen.getByText('Primer párrafo.')).toBeInTheDocument()
    expect(screen.getByText('Segundo párrafo.')).toBeInTheDocument()
    expect(screen.getByText('Tabla de almacenamiento')).toBeInTheDocument()
    // El texto fijo ya no aparece.
    expect(screen.queryByRole('heading', { name: legal.terms.summaryTitle })).toBeNull()
  })
})
