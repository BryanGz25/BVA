import PreviewLogo from '../ui/PreviewLogo'
import { clientSite } from '../../content/es'
import type { Draft } from '../../utils/blankPreview'

type PreviewHeaderProps = {
  draft: Draft
  logoUrl: string | null
  /** Enlaces del menú: las secciones que tiene esta página. */
  nav: readonly { id: string; label: string }[]
  /** Productos en el carrito (solo con el módulo de comercio). */
  cartCount?: number
}

/** Encabezado del sitio del cliente: logo, nombre, menú con sus secciones y, si vende, el carrito. */
export default function PreviewHeader({ draft, logoUrl, nav, cartCount }: PreviewHeaderProps) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-line bg-white px-5 py-3.5 @2xl:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <PreviewLogo name={draft.name} url={logoUrl} shape={draft.logoShape} size={36} />
        <span className="truncate font-(family-name:--pv-font) text-[1.05rem] font-bold text-ink">
          {draft.name || '—'}
        </span>
      </div>
      <div className="flex items-center gap-5">
        <nav
          aria-hidden="true"
          className="hidden items-center gap-5 text-[0.82rem] font-medium text-muted @3xl:flex"
        >
          {nav.map((item, i) => (
            <span key={item.id} className={i === 0 ? 'text-ink' : ''}>
              {item.label}
            </span>
          ))}
        </nav>
        {cartCount !== undefined && (
          <span
            key={cartCount}
            className="inline-flex items-center gap-1.5 rounded-full bg-mist px-3 py-1 text-[0.75rem] font-semibold whitespace-nowrap text-ink animate-[fade-in_250ms_ease-out_both]"
          >
            <span aria-hidden="true">🛒</span>
            {clientSite.shop.cart(cartCount)}
          </span>
        )}
        <span aria-hidden="true" className="flex flex-col gap-1 @3xl:hidden">
          <span className="block h-0.5 w-5 rounded bg-ink" />
          <span className="block h-0.5 w-5 rounded bg-ink" />
          <span className="block h-0.5 w-5 rounded bg-ink" />
        </span>
      </div>
    </div>
  )
}
