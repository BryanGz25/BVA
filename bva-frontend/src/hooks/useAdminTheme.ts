import { useEffect, useState } from 'react'

export type PanelTheme = 'light' | 'dark'

const STORAGE_KEY = 'bva-admin-theme'

/** Lee la preferencia guardada; si no hay, sigue la del sistema operativo. */
function initialTheme(): PanelTheme {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // Sin acceso a localStorage (modo privado estricto): se usa la del sistema.
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

/** Modo claro u oscuro del panel de administración, recordado entre visitas. */
export function useAdminTheme() {
  const [theme, setTheme] = useState<PanelTheme>(initialTheme)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, theme)
    } catch {
      // Si no se puede guardar, el modo dura solo esta visita.
    }
  }, [theme])

  return {
    theme,
    isDark: theme === 'dark',
    toggle: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')),
  }
}
