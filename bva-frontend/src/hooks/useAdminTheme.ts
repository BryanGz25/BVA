import { computed, effect, signal } from '@angular/core'
import { readStorage, writeStorage } from '../utils/storage'
import { IS_BROWSER } from '../utils/browser'

export type PanelTheme = 'light' | 'dark'

const STORAGE_KEY = 'bva-admin-theme'

/** Lee la preferencia guardada; si no hay, sigue la del sistema operativo. */
function initialTheme(): PanelTheme {
  const saved = readStorage(STORAGE_KEY)
  if (saved === 'light' || saved === 'dark') return saved
  return IS_BROWSER && window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

/** Modo claro u oscuro del panel de administración, recordado entre visitas. */
export function useAdminTheme() {
  const theme = signal<PanelTheme>(initialTheme())
  // Si no se puede guardar, el modo dura solo esta visita.
  effect(() => void writeStorage(STORAGE_KEY, theme()))
  return {
    theme: theme.asReadonly(),
    isDark: computed(() => theme() === 'dark'),
    toggle: () => theme.update((t) => (t === 'dark' ? 'light' : 'dark')),
  }
}
