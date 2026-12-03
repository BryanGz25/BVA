import type { ReactNode } from 'react'
import AdminSidebar from './AdminSidebar'
import { adminLive } from '../../content/es'

/**
 * Menú lateral fijo del panel y el contenido de la sección activa (demostración y datos reales).
 * Cada cambio de sección entra con una transición suave.
 */
export default function AdminShell({
  tabs,
  current,
  onTab,
  children,
}: {
  tabs: readonly { id: string; label: string; group?: string }[]
  current: string
  onTab: (id: string) => void
  children: ReactNode
}) {
  return (
    <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[13rem_minmax(0,1fr)]">
      <AdminSidebar tabs={tabs} active={current} onSelect={onTab} label={adminLive.nav} />
      <div key={current} className="min-w-0 animate-panel-in">
        {children}
      </div>
    </div>
  )
}
