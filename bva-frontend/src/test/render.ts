import type { Type } from '@angular/core'
import { TestBed, type ComponentFixture } from '@angular/core/testing'
import { fireEvent, screen, waitFor as domWaitFor } from '@testing-library/dom'
import { flush } from './hook'

export { screen }

/** Dibuja un componente con sus entradas y espera a que termine de cargar lo inmediato. */
export async function render<T>(component: Type<T>, inputs: Record<string, unknown> = {}): Promise<ComponentFixture<T>> {
  const fixture = TestBed.createComponent(component)
  for (const [key, value] of Object.entries(inputs)) fixture.componentRef.setInput(key, value)
  fixture.detectChanges()
  await flush()
  return fixture
}

/**
 * Como `waitFor` de Testing Library, pero deja correr la detección de cambios en cada intento. El plazo
 * es holgado porque las pantallas cargan en diferido (@defer y rutas): con la suite completa corriendo en
 * paralelo, 2 s no alcanzaban. Una prueba que pasa no espera más; solo una que falla tarda en fallar.
 */
export function waitFor<R>(check: () => R, timeout = 10_000): Promise<R> {
  return domWaitFor(
    () => {
      TestBed.tick()
      return check()
    },
    { timeout },
  )
}

/** `findBy…` con detección de cambios: espera a que aparezca el elemento. */
export const findByRole = (role: string, options?: Parameters<typeof screen.getByRole>[1], timeout?: number) =>
  waitFor(() => screen.getByRole(role, options), timeout)
export const findByText = (text: string | RegExp) => waitFor(() => screen.getByText(text))
export const findByLabelText = (text: string | RegExp) => waitFor(() => screen.getByLabelText(text))
export const findByDisplayValue = (value: string | RegExp) => waitFor(() => screen.getByDisplayValue(value))

/** Acciones del usuario: disparan el evento y dejan asentar la pantalla. */
export async function click(element: Element) {
  fireEvent.click(element)
  await flush()
}
/** Escribe en un campo (dispara `input` y `change`). */
export async function type(element: Element, value: string) {
  fireEvent.input(element, { target: { value } })
  fireEvent.change(element, { target: { value } })
  await flush()
}
export async function submit(element: Element) {
  fireEvent.submit(element)
  await flush()
}

/** Enrutador de pruebas: acepta cualquier ruta y se coloca en `url` antes de dibujar. */
export async function routeTo(url: string, state?: Record<string, unknown>) {
  const { Component } = await import('@angular/core')
  const { provideRouter, Router } = await import('@angular/router')
  @Component({ selector: 'bva-test-blank', template: '' })
  class Blank {}
  TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', component: Blank }])] })
  const router = TestBed.inject(Router)
  TestBed.inject((await import('../hooks/useRouter')).LocationService)
  await router.navigateByUrl(url, { state })
  return router
}

/** Enrutador de pruebas con rutas reales: dibuja la ruta `url` dentro de un <router-outlet>. */
export async function renderRoutes(routes: import('@angular/router').Routes, url: string) {
  const { Component } = await import('@angular/core')
  const { provideRouter, Router, RouterOutlet } = await import('@angular/router')
  @Component({ selector: 'bva-test-outlet', imports: [RouterOutlet], template: '<router-outlet />' })
  class Outlet {}
  TestBed.configureTestingModule({ providers: [provideRouter(routes)] })
  const router = TestBed.inject(Router)
  TestBed.inject((await import('../hooks/useRouter')).LocationService)
  const fixture = TestBed.createComponent(Outlet)
  await router.navigateByUrl(url)
  fixture.detectChanges()
  await flush()
  return { router, fixture }
}

export const findByAltText = (text: string | RegExp) => waitFor(() => screen.getByAltText(text))

/** Estado con que se llegó a la ruta actual (lo que se pasa en `navigate(url, { state })`). */
export async function currentState() {
  const { LocationService } = await import('../hooks/useRouter')
  return TestBed.inject(LocationService).state()
}
