import type { CSSProperties, ReactNode } from 'react'
import type { PanelTheme } from '../../hooks/useAdminTheme'

type Props = {
  theme: PanelTheme
  busy?: boolean
  /** Id del título del panel, para nombrar la región. */
  labelledBy?: string
  /** Variables --accent-* con el color de marca del cliente (el de BVA si se omite). */
  accent?: Record<string, string>
  children: ReactNode
}

/** Fondo y ancho de los paneles con sesión, en modo claro u oscuro. */
export default function PanelShell({ theme, busy, labelledBy, accent, children }: Props) {
  return (
    <section
      data-panel-theme={theme}
      aria-busy={busy || undefined}
      aria-labelledby={busy ? undefined : labelledBy}
      style={accent as CSSProperties | undefined}
      className="min-h-dvh bg-canvas bg-[radial-gradient(60rem_28rem_at_85%_-10%,rgb(var(--accent-rgb)/0.10),transparent_70%)] bg-no-repeat pt-header pb-20 text-fg transition-colors duration-300 dark:bg-[radial-gradient(60rem_28rem_at_85%_-10%,rgb(var(--accent-rgb)/0.16),transparent_70%)]"
    >
      <div className="page-container">{children}</div>
    </section>
  )
}
