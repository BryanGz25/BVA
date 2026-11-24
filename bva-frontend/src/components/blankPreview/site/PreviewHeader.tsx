import PreviewLogo from '../../ui/PreviewLogo'
import { blankPreview } from '../../../content/es'
import type { Draft } from '../../../utils/blankPreview'

type PreviewHeaderProps = { draft: Draft; logoUrl: string | null }

/** Encabezado del sitio del cliente: logo, nombre y menú (en celular, ícono de menú). */
export default function PreviewHeader({ draft, logoUrl }: PreviewHeaderProps) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-line bg-white px-5 py-3.5 @2xl:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <PreviewLogo name={draft.name} url={logoUrl} shape={draft.logoShape} size={36} />
        <span className="truncate font-(family-name:--pv-font) text-[1.05rem] font-bold text-ink">
          {draft.name || '—'}
        </span>
      </div>
      <nav aria-hidden="true" className="hidden items-center gap-6 text-[0.85rem] font-medium text-muted @2xl:flex">
        {blankPreview.site.nav.map((item, i) => (
          <span key={item} className={i === 0 ? 'text-ink' : ''}>
            {item}
          </span>
        ))}
      </nav>
      <span aria-hidden="true" className="flex flex-col gap-1 @2xl:hidden">
        <span className="block h-0.5 w-5 rounded bg-ink" />
        <span className="block h-0.5 w-5 rounded bg-ink" />
        <span className="block h-0.5 w-5 rounded bg-ink" />
      </span>
    </div>
  )
}
