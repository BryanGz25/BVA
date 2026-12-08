import { effect, signal } from '@angular/core'
import { IS_BROWSER } from '../utils/browser'

export type PreviewView = 'pagina' | 'panel'
export type PreviewDevice = 'computadora' | 'celular'

/**
 * Controles de la vista de la página de una empresa en el panel: qué se ve (la página pública o
 * el panel del cliente), en qué dispositivo y si está en pantalla completa (Esc la cierra).
 */
export function useSitePreviewControls() {
  const view = signal<PreviewView>('pagina')
  const device = signal<PreviewDevice>('computadora')
  const full = signal(false)

  effect((onCleanup) => {
    if (!full() || !IS_BROWSER) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') full.set(false)
    }
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    onCleanup(() => {
      document.body.style.overflow = overflow
      window.removeEventListener('keydown', onKey)
    })
  })

  return {
    view, setView: (v: PreviewView) => view.set(v), device, setDevice: (d: PreviewDevice) => device.set(d),
    full, openFull: () => full.set(true), closeFull: () => full.set(false),
  }
}
