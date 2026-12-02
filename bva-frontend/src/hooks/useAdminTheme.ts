import { useEffect, useState } from 'react'
import { readStorage, writeStorage } from '../utils/storage'

export type PanelTheme = 'light' | 'dark'

const STORAGE_KEY = 'bva-admin-theme'

/** Lee la preferencia guardada; si no hay, sigue la del sistema operativo. */
function initialTheme(): PanelTheme {
  const saved = readStorage(STORAGE_KEY)
  if (saved === 'light' || saved === 'dark') return saved
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

/** Modo claro u oscuro del panel de administración, recordado entre visitas. */
export function useAdminTheme() {
  const [theme, setTheme] = useState<PanelTheme>(initialTheme)

  // Si no se puede guardar, el modo dura solo esta visita.
  useEffect(() => void writeStorage(STORAGE_KEY, theme), [theme])

  return {
    theme,
    isDark: theme === 'dark',
    toggle: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')),
  }
}
