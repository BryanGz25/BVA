import { Component } from '@angular/core'
import { RouterLink } from '@angular/router'
import { beforeEach, describe, expect, it } from 'vitest'
import { within } from '@testing-library/dom'
import { TestBed } from '@angular/core/testing'
import { fireEvent } from '@testing-library/dom'
import { ModularPlanBuilder } from '../modularPlan/modular-plan-builder'
import { CookieNotice } from '../layout/cookie-notice'
import { PATHS } from '../../routing/paths'
import { click, render, routeTo, screen, waitFor } from '../../test/render'
import { flush } from '../../test/hook'

@Component({ selector: 'bva-test-plan', imports: [ModularPlanBuilder, CookieNotice], template: '<bva-modular-plan-builder /><bva-cookie-notice />' })
class PlanWithNotice {}

@Component({ selector: 'bva-test-notice', imports: [RouterLink, CookieNotice], template: '<a routerLink="/servicios">Ir</a><bva-cookie-notice />' })
class NoticeHost {}

const dialog = () => within(screen.getByRole('dialog', { name: 'Recorrido guiado' }))
const show = async () => {
  await routeTo(PATHS.modularPlan)
  return render(PlanWithNotice)
}

describe('recorrido guiado', () => {
  beforeEach(() => window.localStorage.clear())

  it('se ofrece la primera vez, avanza, retrocede y se cierra con Esc', async () => {
    await show()
    await click(screen.getByRole('button', { name: 'Ver cómo funciona' }))
    expect(dialog().getByText('1 de 6')).toBeInTheDocument()
    await click(dialog().getByRole('button', { name: 'Siguiente' }))
    expect(dialog().getByText('2 de 6')).toBeInTheDocument()
    await click(dialog().getByRole('button', { name: 'Atrás' }))
    expect(dialog().getByText('1 de 6')).toBeInTheDocument()
    fireEvent.keyDown(window, { key: 'Escape' })
    await flush()
    expect(screen.queryByRole('dialog', { name: 'Recorrido guiado' })).not.toBeInTheDocument()
  })

  it('al cerrarlo queda «¿Cómo funciona?» para verlo otra vez, y se recuerda', async () => {
    const first = await show()
    await click(screen.getByRole('button', { name: 'Ahora no' }))
    expect(screen.getByRole('button', { name: /Cómo funciona/ })).toBeInTheDocument()
    first.destroy()
    TestBed.resetTestingModule()
    document.body.replaceChildren()
    await show()
    expect(screen.queryByRole('button', { name: 'Ver cómo funciona' })).not.toBeInTheDocument()
    await click(screen.getByRole('button', { name: /Cómo funciona/ }))
    expect(screen.getByRole('dialog', { name: 'Recorrido guiado' })).toBeInTheDocument()
  })

  it('el último paso termina el recorrido', async () => {
    await show()
    await click(screen.getByRole('button', { name: 'Ver cómo funciona' }))
    for (let i = 0; i < 5; i += 1) await click(dialog().getByRole('button', { name: 'Siguiente' }))
    await click(dialog().getByRole('button', { name: '¡Empezar!' }))
    expect(screen.queryByRole('dialog', { name: 'Recorrido guiado' })).not.toBeInTheDocument()
  })

  it('empezar el recorrido aparta el aviso de cookies', async () => {
    await show()
    expect(screen.getByRole('region', { name: 'Aviso de cookies' })).toBeInTheDocument()
    await click(screen.getByRole('button', { name: 'Ver cómo funciona' }))
    expect(screen.queryByRole('region', { name: 'Aviso de cookies' })).not.toBeInTheDocument()
  })
})

describe('aviso de cookies', () => {
  beforeEach(() => window.localStorage.clear())

  it('se queda al cambiar de página y solo se cierra con «Aceptar»; después no vuelve', async () => {
    await routeTo('/')
    const first = await render(NoticeHost)
    expect(screen.getByRole('region', { name: 'Aviso de cookies' })).toBeInTheDocument()
    await click(screen.getByRole('link', { name: 'Ir' }))
    await flush()
    expect(screen.getByRole('region', { name: 'Aviso de cookies' })).toBeInTheDocument()
    await click(screen.getByRole('button', { name: 'Aceptar' }))
    expect(screen.queryByRole('region', { name: 'Aviso de cookies' })).not.toBeInTheDocument()
    first.destroy()
    TestBed.resetTestingModule()
    document.body.replaceChildren()
    await routeTo('/')
    await render(NoticeHost)
    expect(screen.queryByRole('region', { name: 'Aviso de cookies' })).not.toBeInTheDocument()
  })

  it('el recorrido guiado lo aparta sin darlo por aceptado: vuelve en la siguiente página', async () => {
    await routeTo('/')
    await render(NoticeHost)
    window.dispatchEvent(new Event('bva:tour-start'))
    await flush()
    expect(screen.queryByRole('region', { name: 'Aviso de cookies' })).not.toBeInTheDocument()
    await click(screen.getByRole('link', { name: 'Ir' }))
    await waitFor(() => expect(screen.getByRole('region', { name: 'Aviso de cookies' })).toBeInTheDocument())
    expect(window.localStorage.getItem('bva:aviso-cookies')).toBeNull()
  })
})
