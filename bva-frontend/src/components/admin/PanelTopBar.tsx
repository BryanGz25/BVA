import type { ReactNode } from 'react'
import AdminThemeSwitch from './AdminThemeSwitch'

type Props = {
  title: string
  titleId: string
  subtitle: string
  /** Marca a la izquierda del título (p. ej. la inicial de la empresa). */
  leading?: ReactNode
  isDark: boolean
  onToggleTheme: () => void
  /** Herramientas en el centro de la barra (p. ej. la búsqueda general). */
  center?: ReactNode
  /** Sin esta función no se muestra el botón (p. ej. en la demostración sin servidor). */
  onLogout?: () => void
  logoutLabel: string
}

/**
 * Barra superior de los paneles: queda fija bajo el encabezado del sitio al desplazarse, con el
 * nombre, quién inició sesión, el modo claro u oscuro y "Cerrar sesión" siempre a mano.
 */
export default function PanelTopBar({
  title,
  titleId,
  subtitle,
  leading,
  center,
  isDark,
  onToggleTheme,
  onLogout,
  logoutLabel,
}: Props) {
  return (
    <header className="sticky top-header z-30 -mx-gutter flex h-panelbar items-center justify-between gap-4 border-b border-edge bg-canvas/90 px-gutter backdrop-blur-md transition-colors duration-300">
      <div className="flex min-w-0 items-center gap-3 sm:gap-4">
        {leading}
        <div className="min-w-0">
          <h1
            id={titleId}
            className="truncate font-display text-xl font-semibold sm:text-2xl lg:text-3xl"
          >
            {title}
          </h1>
          <p className="mt-0.5 truncate text-xs text-dim sm:text-sm">{subtitle}</p>
        </div>
      </div>
      {center && <div className="flex min-w-0 flex-1 justify-center">{center}</div>}
      <div className="flex shrink-0 items-center gap-3">
        <AdminThemeSwitch isDark={isDark} onToggle={onToggleTheme} />
        {onLogout && (
          <button
            type="button"
            onClick={onLogout}
            className="min-h-9 cursor-pointer rounded-md border border-edge bg-surface px-3 text-sm font-semibold transition-colors hover:bg-subtle"
          >
            {logoutLabel}
          </button>
        )}
      </div>
    </header>
  )
}
