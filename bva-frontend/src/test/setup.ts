// jsdom no trae IntersectionObserver: en las pruebas nada "entra en pantalla",
// así las escenas 3D no se cargan y no hace falta WebGL.
class NoopIntersectionObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return []
  }
}
globalThis.IntersectionObserver = NoopIntersectionObserver as unknown as typeof IntersectionObserver
window.scrollTo = () => {}
import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'
import { TestBed } from '@angular/core/testing'

// Cada prueba parte de una pantalla limpia: se destruyen los componentes que dejó la anterior.
afterEach(() => {
  TestBed.resetTestingModule()
  document.body.replaceChildren()
})
