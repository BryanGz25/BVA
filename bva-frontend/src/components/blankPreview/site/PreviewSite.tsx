import PreviewZone from './PreviewZone'
import PreviewHeader from './PreviewHeader'
import PreviewHero from './PreviewHero'
import PreviewItems from './PreviewItems'
import PreviewContact from './PreviewContact'
import { blankPreview } from '../../../content/es'
import { whatsappLink, type Draft, type PreviewZoneId } from '../../../utils/blankPreview'

type PreviewSiteProps = {
  draft: Draft
  logoUrl: string | null
  /** Foto propia de portada (solo en memoria). */
  coverUrl: string | null
  /** Zona que se está editando; se resalta. */
  zone: PreviewZoneId | null
  /** Nombre corto del paso actual, para la etiqueta de la zona. */
  stepLabel: string
  /** Al tocar "Editar …" en una zona, el asistente salta al paso que la cambia. */
  onEditZone?: (zone: PreviewZoneId) => void
}

/**
 * Página de ejemplo del cliente. Se adapta al ancho del marco (consultas de contenedor),
 * así el modo "celular" del marco muestra la versión móvil aunque la pantalla sea grande.
 */
export default function PreviewSite({
  draft,
  logoUrl,
  coverUrl,
  zone,
  stepLabel,
  onEditZone,
}: PreviewSiteProps) {
  const whatsappHref = whatsappLink(draft.whatsapp, draft.name)
  const zoneProps = (id: PreviewZoneId) => ({
    zone: id,
    active: zone === id,
    label: stepLabel,
    editName: blankPreview.guide.zones[id],
    onEdit: onEditZone ? () => onEditZone(id) : undefined,
  })
  return (
    <div className="@container relative min-h-full bg-white font-body text-ink select-text">
      <PreviewZone {...zoneProps('header')} as="header">
        <PreviewHeader draft={draft} logoUrl={logoUrl} />
      </PreviewZone>
      <PreviewZone {...zoneProps('hero')}>
        <PreviewHero draft={draft} coverUrl={coverUrl} />
      </PreviewZone>
      <PreviewZone {...zoneProps('items')}>
        <PreviewItems draft={draft} />
      </PreviewZone>
      <PreviewZone {...zoneProps('contact')}>
        <PreviewContact draft={draft} whatsappHref={whatsappHref} />
      </PreviewZone>
      <footer className="bg-ink px-5 py-6 text-[0.8rem] text-muted-on-dark @2xl:px-10">
        {blankPreview.site.footer(draft.name || '—')}
      </footer>
      {whatsappHref && (
        <div className="pointer-events-none sticky bottom-3 z-10 flex justify-end px-3">
          <span
            aria-hidden="true"
            className="grid size-12 place-items-center rounded-full bg-[#25d366] text-[1.1rem] text-ink shadow-lg animate-[rise_420ms_var(--ease-brand)_both]"
          >
            ●
          </span>
        </div>
      )}
    </div>
  )
}
