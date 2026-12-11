import { DestroyRef, afterNextRender, computed, inject, signal } from '@angular/core'
import { cachedSiteDecor, fetchSiteDecor, rememberSiteDecor } from '../services/decorService'
import { resolveDecor, type DecorMode, type Season } from '../utils/seasons'

/**
 * La festividad que se dibuja en la web de BVA: la que eligió el equipo en el panel (o la del
 * calendario). Se llama en un contexto de inyección. Al prerenderizar no hay decoración (el HTML
 * del servidor y el primer dibujo coinciden); en el navegador usa al instante la última conocida y
 * luego confirma con la API. Si la API falla, se queda con la conocida.
 */
export function useSiteDecor(): () => Season | null {
  const mode = signal<DecorMode>('off')
  const controller = new AbortController()
  inject(DestroyRef).onDestroy(() => controller.abort())
  afterNextRender(() => {
    mode.set(cachedSiteDecor())
    fetchSiteDecor(controller.signal)
      .then((fresh) => {
        mode.set(fresh)
        rememberSiteDecor(fresh)
      })
      .catch(() => undefined)
  })
  return computed(() => resolveDecor(mode()))
}
