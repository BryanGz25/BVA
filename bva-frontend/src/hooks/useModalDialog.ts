import { effect } from '@angular/core'

/**
 * Abre o cierra un <dialog> nativo según `open`. El modal deja el foco dentro y Esc lo cierra
 * (eso dispara su evento `close`, que el componente avisa hacia afuera).
 */
export function useModalDialog(dialog: () => HTMLDialogElement | null | undefined, open: () => boolean) {
  effect(() => {
    const el = dialog()
    const shouldOpen = open()
    if (!el) return
    if (shouldOpen && !el.open) el.showModal?.()
    if (!shouldOpen && el.open) el.close()
  })
}
