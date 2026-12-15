import { ElementRef, afterRenderEffect, inject } from '@angular/core'

/**
 * Menú con desplazamiento propio: al cambiar la sección activa, la deja a la vista dentro del menú
 * (sin mover la página). `active` es un getter con el id activo. Se llama en un contexto de inyección.
 */
export function useActiveInView(active: () => string) {
  const host = inject<ElementRef<HTMLElement>>(ElementRef)
  afterRenderEffect(() => {
    active()
    const box = host.nativeElement
    if (box.scrollHeight <= box.clientHeight) return
    const item = box.querySelector<HTMLElement>('[aria-current="page"]')
    if (!item) return
    const top = item.offsetTop - box.offsetTop
    if (top < box.scrollTop || top + item.offsetHeight > box.scrollTop + box.clientHeight) {
      box.scrollTo({ top: Math.max(0, top - box.clientHeight / 3) })
    }
  })
}
