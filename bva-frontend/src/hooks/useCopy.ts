import { DestroyRef, inject, signal } from '@angular/core'
import { IS_BROWSER } from '../utils/browser'

/** Copia un texto al portapapeles y marca «copiado» por unos segundos. */
export function useCopy(value: () => string) {
  const copied = signal(false)
  let timer: number | undefined
  inject(DestroyRef).onDestroy(() => IS_BROWSER && window.clearTimeout(timer))
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value())
      copied.set(true)
      window.clearTimeout(timer)
      timer = window.setTimeout(() => copied.set(false), 2500)
    } catch {
      // Sin permiso de portapapeles: el código sigue a la vista para copiarlo a mano.
    }
  }
  return { copied: copied.asReadonly(), copy }
}
