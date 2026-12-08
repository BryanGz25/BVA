import { beforeEach, describe, expect, it } from 'vitest'
import { within } from '@testing-library/dom'
import { BlankPreviewBuilder } from './blank-preview-builder'
import { PATHS } from '../../routing/paths'
import { click, currentState, findByRole, renderRoutes, screen, type, waitFor } from '../../test/render'
import { Component } from '@angular/core'

@Component({ selector: 'bva-test-contact', template: '' })
class Contact {}

const routes = [
  { path: PATHS.blankPreview.slice(1), component: BlankPreviewBuilder },
  { path: PATHS.contact.slice(1), component: Contact },
]
const show = () => renderRoutes(routes, PATHS.blankPreview)
const next = () => click(screen.getByRole('button', { name: /Siguiente/ }))
const preview = () => within(screen.getByRole('region', { name: /Vista previa de la página/ }))

describe('editor guiado de la página blanca', () => {
  beforeEach(() => window.localStorage.clear())

  it('la plantilla elegida se ve al instante en la vista previa', async () => {
    await show()
    await click(screen.getByRole('button', { name: /Taller o servicio técnico/ }))
    expect(preview().getByText('Su carro en buenas manos')).toBeInTheDocument()
    expect(preview().getByText('Cambio de aceite')).toBeInTheDocument()
  })

  it('guía paso a paso, bloquea sin nombre y refleja lo que se escribe', async () => {
    await show()
    await next()
    expect(screen.getByRole('heading', { name: 'Su marca' })).toBeInTheDocument()
    const name = screen.getByLabelText('Nombre del negocio')
    await type(name, '')
    await next()
    expect(screen.getByRole('heading', { name: 'Su marca' })).toBeInTheDocument()
    expect(screen.getAllByText('Escriba el nombre de su negocio.').length).toBeGreaterThan(0)

    await type(name, 'Pulpería La Amistad')
    expect(preview().getAllByText('Pulpería La Amistad').length).toBeGreaterThan(0)
    expect(preview().getByText('Está editando: Marca')).toBeInTheDocument()
    await next()
    expect(screen.getByRole('heading', { name: 'Colores y letra' })).toBeInTheDocument()
  })

  it('tocar una parte de la página lleva al paso que la edita', async () => {
    await show()
    await click(preview().getByRole('button', { name: 'Editar los productos' }))
    expect(screen.getByRole('heading', { name: 'Productos o servicios' })).toBeInTheDocument()
    expect(preview().getByText('Está editando: Productos')).toBeInTheDocument()
  })

  it('"Empezar de nuevo" pide confirmación antes de borrar', async () => {
    await show()
    await click(screen.getByRole('button', { name: /Taller o servicio técnico/ }))
    await click(screen.getByRole('button', { name: 'Empezar de nuevo' }))
    await click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(preview().getByText('Su carro en buenas manos')).toBeInTheDocument()
    await click(screen.getByRole('button', { name: 'Empezar de nuevo' }))
    await click(screen.getByRole('button', { name: 'Sí, empezar de nuevo' }))
    expect(preview().queryByText('Su carro en buenas manos')).not.toBeInTheDocument()
  })

  it('al final lleva a contacto con la elección escrita en el mensaje', async () => {
    await show()
    for (let i = 0; i < 7; i += 1) await next()
    expect(screen.getByRole('heading', { name: 'Elija su plan y publique' })).toBeInTheDocument()
    await click(screen.getByRole('button', { name: /Premium/ }))
    expect(screen.getByText('cafe-la-esquina.com')).toBeInTheDocument()
    await click(screen.getByRole('button', { name: /Básica/ }))
    expect(screen.getByText('cafe-la-esquina.bva.cr')).toBeInTheDocument()
    await click(screen.getByRole('radio', { name: /Mensual/ }))
    await click(screen.getByRole('button', { name: 'Publicar vista previa' }))
    await click(await findByRole('button', { name: 'Quiero esta página' }, 8000))
    await waitFor(async () => expect(JSON.stringify(await currentState())).toContain('Café La Esquina'))
    const state = JSON.stringify(await currentState())
    expect(state).toContain('página blanca')
    expect(state).toContain('Plan: Básica')
    expect(state).toContain('Forma de pago: Mensual')
  }, 15_000)
})
