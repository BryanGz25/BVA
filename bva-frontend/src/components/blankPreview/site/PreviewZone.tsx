import type { ReactNode } from 'react'
import { blankPreview, wizard } from '../../../content/es'

type PreviewZoneProps = {
  zone: string
  active: boolean
  /** Nombre del paso que edita esta zona (aparece en la etiqueta). */
  label: string
  /** Lo que se edita en esta zona ("la portada"), para el botón "Editar …". */
  editName: string
  /** Sin `onEdit` la zona es de solo lectura (por ejemplo, en el panel de administración). */
  onEdit?: () => void
  as?: 'header' | 'section' | 'footer'
  className?: string
  children: ReactNode
}

/**
 * Zona de la página de ejemplo. La que se está editando lleva un marco azul y la etiqueta
 * "Está editando: …". Las demás muestran un botón "Editar …" (al pasar el ratón, o siempre en
 * pantallas táctiles) que lleva al paso del asistente que las cambia.
 */
export default function PreviewZone({
  zone,
  active,
  label,
  editName,
  onEdit,
  as: Tag = 'section',
  className = '',
  children,
}: PreviewZoneProps) {
  return (
    <Tag data-zone={zone} className={`group relative ${className}`}>
      {children}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-1 z-20 rounded-md outline-2 outline-dashed outline-blue transition-opacity duration-[520ms] ease-brand ${active ? 'opacity-100' : `opacity-0 ${onEdit ? 'group-hover:opacity-40' : ''}`}`}
      />
      {active ? (
        // Va sobre el borde inferior (como una leyenda) para no tapar el contenido de la zona.
        <span className="pointer-events-none absolute bottom-1 left-3 z-20 translate-y-1/2 rounded-full bg-blue px-2.5 py-1 text-[0.65rem] font-bold tracking-[0.08em] text-white uppercase shadow-md animate-[rise_420ms_var(--ease-brand)_both]">
          {blankPreview.guide.editing}: {label}
        </span>
      ) : (
        onEdit && (
          <button
            type="button"
            onClick={onEdit}
            className="absolute top-2 right-2 z-20 cursor-pointer rounded-full bg-white px-3 py-1.5 text-[0.7rem] font-bold text-ink opacity-0 shadow-md transition-opacity duration-[200ms] group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-90"
          >
            <span aria-hidden="true">✎ </span>
            {wizard.edit(editName)}
          </button>
        )
      )}
    </Tag>
  )
}
