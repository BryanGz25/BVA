import { effect, signal, untracked } from '@angular/core'
import { useAction, useResource } from './useResource'
import { fetchAdminDecor, saveAdminDecor } from '../services/decorService'
import { adminLive, decor as text } from '../content/es'
import type { DecorMode } from '../utils/seasons'

/**
 * Decoración de temporada de la web de BVA, para el panel: la carga, la deja elegir y la guarda.
 * Se llama en un contexto de inyección.
 */
export function useAdminDecor() {
  const current = useResource(fetchAdminDecor)
  const mode = signal<DecorMode>('auto')
  const action = useAction(adminLive.saveError)
  // Al llegar lo guardado, se muestra como elegido (sin pisar lo que la persona ya cambió después).
  effect(() => {
    const saved = current.data()
    if (saved) untracked(() => mode.set(saved))
  })
  const save = () => action.run(() => saveAdminDecor(mode()), text.admin.saved)
  return { current, mode, action, save }
}
