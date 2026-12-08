import { TestBed } from '@angular/core/testing'

/** Ejecuta un hook `useX` en un contexto de inyección, como lo haría un componente. */
export function renderHook<T>(fn: () => T): T {
  return TestBed.runInInjectionContext(fn)
}

/** Deja correr los efectos pendientes y las promesas ya resueltas. */
export async function flush() {
  for (let i = 0; i < 4; i++) {
    TestBed.tick()
    await Promise.resolve()
  }
}

/** Ejecuta una acción y deja asentar los efectos que provoca. */
export async function act<T>(work: () => T | Promise<T>): Promise<T> {
  const value = await work()
  await flush()
  return value
}

/** Reintenta la comprobación hasta que se cumpla o se acabe el plazo. */
export async function waitFor(check: () => void, timeout = 2000) {
  const end = Date.now() + timeout
  for (;;) {
    TestBed.tick()
    try {
      check()
      return
    } catch (error) {
      if (Date.now() > end) throw error
      await new Promise((resolve) => setTimeout(resolve, 5))
    }
  }
}
