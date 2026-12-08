import { Component } from '@angular/core'
import { beforeEach, describe, expect, it } from 'vitest'
import { within } from '@testing-library/dom'
import { IdeaBuilder } from './idea-builder'
import { PathChooser } from '../story/path-chooser'
import { PATHS } from '../../routing/paths'
import { click, currentState, render, renderRoutes, routeTo, screen, type, waitFor } from '../../test/render'

@Component({ selector: 'bva-test-contact', template: '' })
class Contact {}

const next = () => click(screen.getByRole('button', { name: 'Siguiente →' }))
const show = () =>
  renderRoutes([{ path: PATHS.customIdea.slice(1), component: IdeaBuilder }, { path: PATHS.contact.slice(1), component: Contact }], PATHS.customIdea)

describe('Construyamos su idea', () => {
  beforeEach(() => window.localStorage.clear())

  it('pide responder antes de avanzar', async () => {
    await show()
    await next()
    expect(screen.getByRole('alert')).toHaveTextContent(/Marque al menos una opción/)
  })

  it('sugiere el camino más simple según lo que marca', async () => {
    await show()
    await click(screen.getByRole('checkbox', { name: /Solo una página para mostrar mi negocio/ }))
    expect(screen.getByText('Quizá le basta una página blanca')).toBeInTheDocument()
    await click(screen.getByRole('checkbox', { name: /Un asistente con IA/ }))
    expect(screen.getByText('La página modular ya hace parte de esto')).toBeInTheDocument()
    await click(screen.getByRole('checkbox', { name: /Una aplicación para celular/ }))
    expect(screen.getByText('Esto es para una solución a la medida')).toBeInTheDocument()
  })

  it('completa los cinco pasos y envía la idea al contacto, sin ser una compra', async () => {
    await show()
    await click(screen.getByRole('checkbox', { name: /Un sistema para mi negocio/ }))
    await next()
    await type(screen.getByLabelText(/Su idea o problema/), 'Quiero ver mi inventario desde el celular.')
    await next()
    await click(screen.getByRole('checkbox', { name: 'Mi equipo' }))
    await next()
    await click(screen.getByRole('radio', { name: 'Sin prisa' }))
    await click(within(screen.getByRole('radiogroup', { name: /presupuesto/ })).getByRole('radio', { name: 'Aún no lo sé' }))
    await next()
    expect(screen.getByRole('heading', { name: 'Revise su idea y envíela' })).toBeInTheDocument()
    await click(screen.getByRole('button', { name: 'Enviar mi idea' }))
    await waitFor(async () => expect((await currentState())['prefill']).toBeDefined())
    const state = (await currentState()) as { prefill: { offering: string; message: string } }
    expect(state.prefill.offering).toBe('custom')
    expect(state.prefill.message).toContain('inventario desde el celular')
  })
})

describe('tres caminos', () => {
  it('lleva a la página blanca, la modular y la idea a la medida', async () => {
    await routeTo('/')
    await render(PathChooser)
    expect(screen.getByRole('link', { name: /Armar mi página blanca/ })).toHaveAttribute('href', PATHS.blankPreview)
    expect(screen.getByRole('link', { name: /Armar mi plan/ })).toHaveAttribute('href', PATHS.modularPlan)
    expect(screen.getByRole('link', { name: /Contar mi idea/ })).toHaveAttribute('href', PATHS.customIdea)
  })
})
