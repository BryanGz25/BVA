import type { ReactNode, Ref } from 'react'

type BrowserWindowProps = {
  /** Dirección que se muestra en la barra (sin https://). */
  url: string
  /** Punto verde en la barra: la página está "en línea". */
  live?: boolean
  /** Nombre de la región desplazable, para lectores de pantalla. */
  label: string
  scrollRef?: Ref<HTMLDivElement>
  className?: string
  /** Capas encima del contenido (carga, avisos). */
  overlay?: ReactNode
  /** Botones al final de la barra de dirección (por ejemplo, ampliar la vista). */
  actions?: ReactNode
  children: ReactNode
}

/**
 * Marco de navegador para vistas previas: barra con los tres puntos y la dirección, y un área
 * con desplazamiento propio. El contenido se desplaza sin mover la página completa.
 */
export default function BrowserWindow({ url, live = false, label, scrollRef, className = '', overlay, actions, children }: BrowserWindowProps) {
  return (
    <div
      className={`relative mx-auto flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-line bg-white shadow-[0_30px_80px_-40px_rgba(10,10,11,0.45)] ${className}`}
    >
      <div className="flex items-center gap-3 border-b border-line bg-mist px-4 py-2.5">
        <span aria-hidden="true" className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-[#ff5f57]" />
          <span className="size-2.5 rounded-full bg-[#febc2e]" />
          <span className="size-2.5 rounded-full bg-[#28c840]" />
        </span>
        <span className="flex min-w-0 flex-1 items-center gap-2 rounded-full bg-white px-3 py-1 text-[0.75rem] text-muted">
          <span aria-hidden="true" className={live ? 'text-success' : ''}>●</span>
          <span className="truncate">{url}</span>
        </span>
        {actions}
      </div>
      <div
        ref={scrollRef}
        role="region"
        aria-label={label}
        tabIndex={0}
        className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain"
      >
        {children}
      </div>
      {overlay}
    </div>
  )
}
