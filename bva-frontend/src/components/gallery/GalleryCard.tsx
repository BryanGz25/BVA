import { memo } from 'react'
import Button from '../ui/Button'
import PreviewSite from '../clientSite/PreviewSite'
import { useInView } from '../../hooks/useInView'
import { exampleSite, exampleTarget } from '../../utils/gallery'
import { exampleText } from '../../utils/galleryText'
import { gallery } from '../../content/es'
import type { GalleryExample } from '../../config/gallery'

const NOOP = null
/** Miniatura sin foco ni clics: React 18 no tipa `inert`, se pasa tal cual al DOM. */
const INERT = { inert: "" } as object

/**
 * Tarjeta de un ejemplo: miniatura en vivo (la página real reducida, que se dibuja solo al
 * acercarse a la pantalla), qué es y dos acciones: verla en grande o empezar desde ella.
 * `first`: la primera tarjeta lleva las marcas del recorrido guiado.
 */
function GalleryCardBase({ example, onView, first = false }: { example: GalleryExample; onView: (id: string) => void; first?: boolean }) {
  const [ref, near] = useInView<HTMLDivElement>({ rootMargin: '300px', once: true })
  const t = exampleText(example)
  const target = exampleTarget(example)
  return (
    <li data-tour={first ? 'ejemplo' : undefined} className="flex flex-col overflow-hidden rounded-lg border border-line bg-white transition-[transform,box-shadow] duration-220 ease-brand hover:-translate-y-1 hover:shadow-[0_24px_60px_-30px_rgba(10,10,11,0.35)]">
      {/* Se observa el recuadro (siempre mide 240 px), no la página reducida, que vacía mide 0. */}
      <div ref={ref} className="relative h-60 shrink-0 overflow-hidden border-b border-line bg-mist">
        <div aria-hidden="true" {...INERT} className="pointer-events-none absolute top-0 left-0 w-[333.4%] origin-top-left scale-[0.3]">
          {near && <PreviewSite site={exampleSite(example)} logoUrl={NOOP} coverUrl={NOOP} zone={NOOP} stepLabel="" />}
        </div>
        <button
          type="button"
          onClick={() => onView(example.id)}
          aria-label={`${gallery.view}: ${t.name}`}
          className="group absolute inset-0 flex cursor-zoom-in items-end justify-center"
        >
          <span className="w-full bg-[linear-gradient(transparent,rgba(10,10,11,0.55))] pt-10 pb-3 text-center text-[0.8rem] font-semibold text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
            {gallery.view} ⤢
          </span>
        </button>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <div className="flex flex-wrap gap-2 text-[0.72rem] font-semibold">
          <span className={`rounded-full px-2.5 py-0.5 ${example.kind === 'modular' ? 'bg-blue text-white' : 'bg-ink text-white'}`}>{t.kind}</span>
          <span className="rounded-full bg-mist px-2.5 py-0.5">{t.business}</span>
        </div>
        <h3 className="text-[1.15rem]">{t.name}</h3>
        <p className="text-[0.85rem] text-muted">
          {t.layout} · {t.detail}
        </p>
        <div className="mt-auto flex flex-wrap gap-2 pt-3">
          {/* Sin cortar el texto: si no caben juntos, «Ver en grande» baja a su propia fila. */}
          <Button to={target.to} state={target.state} data-tour={first ? 'usar' : undefined} className="flex-1 whitespace-nowrap">
            {gallery.use}
          </Button>
          <Button variant="secondary" onClick={() => onView(example.id)} className="flex-1 whitespace-nowrap">
            {gallery.view}
          </Button>
        </div>
      </div>
    </li>
  )
}

export default memo(GalleryCardBase)
