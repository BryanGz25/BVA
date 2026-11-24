import type { ReactNode } from 'react'
import { blankPreview } from '../../../content/es'

type PreviewZoneProps = {
  zone: string
  active: boolean
  /** Nombre del paso que edita esta zona (aparece en la etiqueta). */
  label: string
  as?: 'header' | 'section' | 'footer'
  className?: string
  children: ReactNode
}

/**
 * Zona de la página de ejemplo. La que se está editando lleva un marco azul y una etiqueta
 * "Está editando: …" para que la persona vea qué parte cambia con cada paso.
 */
export default function PreviewZone({ zone, active, label, as: Tag = 'section', className = '', children }: PreviewZoneProps) {
  return (
    <Tag data-zone={zone} className={`relative ${className}`}>
      {children}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-1 z-20 rounded-md outline-2 outline-dashed outline-blue transition-opacity duration-[520ms] ease-brand ${active ? 'opacity-100' : 'opacity-0'}`}
      />
      {active && (
        // Va sobre el borde inferior (como una leyenda) para no tapar el contenido de la zona.
        <span className="pointer-events-none absolute bottom-1 left-3 z-20 translate-y-1/2 rounded-full bg-blue px-2.5 py-1 text-[0.65rem] font-bold tracking-[0.08em] text-white uppercase shadow-md animate-[rise_420ms_var(--ease-brand)_both]">
          {blankPreview.guide.editing}: {label}
        </span>
      )}
    </Tag>
  )
}
