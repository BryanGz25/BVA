import { expect, it, vi } from 'vitest'
import { signal } from '@angular/core'
import { useCrmLoad } from './useCrmLoad'
import { usePanelResource } from './usePanelData'
import { renderHook, waitFor } from '../test/hook'

// Las entradas de un componente aún no existen cuando se crea: leerlas ahí lanza NG0950.
// Estos hooks deben esperar al efecto para leer sus funciones.
const notYet = <T>(value: () => T) => {
  const ready = signal(false)
  return { ready, read: () => (ready() ? value() : (() => { throw new Error('entrada leída antes de tiempo') })()) }
}

it('useCrmLoad no lee la ruta al crearse', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{"items":[]}', { status: 200 })))
  const input = notYet(() => '/crm/clientes')
  const load = renderHook(() => useCrmLoad(input.read))
  expect(load.loading()).toBe(true)
  input.ready.set(true)
  await waitFor(() => expect(load.loading()).toBe(false))
  vi.unstubAllGlobals()
})

it('usePanelResource no evalúa «enabled» al crearse', async () => {
  const input = notYet(() => true)
  const load = renderHook(() => usePanelResource(async () => 'ok', input.read))
  expect(load.loading()).toBe(true)
  input.ready.set(true)
  await waitFor(() => expect(load.data()).toBe('ok'))
})
