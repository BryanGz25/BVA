import Button from '../ui/Button'
import BrowserWindow from '../ui/BrowserWindow'
import PreviewSite from '../clientSite/PreviewSite'
import { FilterChips } from '../admin/AdminCard'
import { exampleSite, exampleTarget } from '../../utils/gallery'
import { siteAddress } from '../../utils/blankPreview'
import { exampleText } from '../../utils/galleryText'
import { gallery } from '../../content/es'
import type { GalleryApi, ViewerDevice } from '../../hooks/useGallery'

const DEVICES: { id: ViewerDevice; label: string }[] = [
  { id: 'computadora', label: gallery.desktop },
  { id: 'celular', label: gallery.mobile },
]

/**
 * Visor en grande de un ejemplo: la página completa, navegable, en computadora o celular, con el
 * botón para empezar desde ella. Es un <dialog> modal: Esc o «Cerrar» lo cierran.
 */
export default function GalleryViewer({ api }: { api: GalleryApi }) {
  const { open, close, device, setDevice, dialogRef } = api
  const t = open ? exampleText(open) : null
  const target = open ? exampleTarget(open) : null
  return (
    <dialog
      ref={dialogRef}
      onClose={close}
      aria-label={t ? gallery.previewOf(t.name) : gallery.view}
      className="m-auto h-[min(92svh,960px)] w-[min(96vw,1320px)] max-w-none overflow-hidden rounded-lg border-0 bg-mist p-0 text-ink shadow-2xl backdrop:bg-[rgba(10,10,11,0.7)] backdrop:backdrop-blur-sm"
    >
      {open && t && target && (
        <div className="flex h-full flex-col gap-4 p-5 max-[520px]:p-3">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 flex-col">
              <span className="text-[0.75rem] font-semibold tracking-[0.12em] text-blue-strong uppercase">
                {t.kind} · {t.business}
              </span>
              <p className="font-display text-[1.25rem] font-bold">{t.name}</p>
              <p className="text-[0.8rem] text-muted">{t.layout} · {t.detail}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <FilterChips options={DEVICES} value={device} onChange={setDevice} label={gallery.device} />
              <Button to={target.to} state={target.state}>{gallery.use}</Button>
              <Button variant="secondary" onClick={close}>{gallery.close}</Button>
            </div>
          </header>
          <BrowserWindow
            url={siteAddress(t.name, open.plan ?? 'negocio')}
            live
            label={gallery.previewOf(t.name)}
            className={`w-full transition-[max-width] duration-[420ms] ease-brand ${device === 'celular' ? 'max-w-[400px]' : 'max-w-none'}`}
          >
            <PreviewSite site={exampleSite(open)} logoUrl={null} coverUrl={null} zone={null} stepLabel="" />
          </BrowserWindow>
        </div>
      )}
    </dialog>
  )
}
