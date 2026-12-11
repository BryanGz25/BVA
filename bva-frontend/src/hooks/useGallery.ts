import { computed, effect, signal } from '@angular/core'
import { GALLERY_EXAMPLES, type GalleryExample } from '../config/gallery'
import { ALL, filterExamples, galleryTemplates, type GalleryFilters, type KindFilter } from '../utils/gallery'
import { IS_BROWSER } from '../utils/browser'

/** `?ver=<id>` abre ese ejemplo en el visor (lo usan los enlaces de la vista previa de agentes). */
function exampleFromUrl(): string | null {
  if (!IS_BROWSER) return null
  const id = new URLSearchParams(window.location.search).get('ver')
  return GALLERY_EXAMPLES.some((e) => e.id === id) ? id : null
}

export type ViewerDevice = 'computadora' | 'celular'

/**
 * Galería: filtros (tipo y rubro), ejemplos visibles y el visor en grande, que es un <dialog>
 * nativo (Esc lo cierra y el foco queda dentro mientras está abierto). `dialog` entrega el elemento.
 */
export function useGallery(dialog: () => HTMLDialogElement | null | undefined) {
  const filters = signal<GalleryFilters>({ kind: ALL, template: ALL })
  const openId = signal<string | null>(exampleFromUrl())
  const device = signal<ViewerDevice>('computadora')

  const examples = computed(() => filterExamples(filters()))
  const templates = galleryTemplates()
  const open = computed<GalleryExample | null>(() => GALLERY_EXAMPLES.find((e) => e.id === openId()) ?? null)

  effect(() => {
    const el = dialog()
    const id = openId()
    if (!el) return
    if (id && !el.open) el.showModal?.()
    if (!id && el.open) el.close()
  })

  return {
    filters: filters.asReadonly(),
    setKind: (kind: KindFilter) => filters.update((f) => ({ ...f, kind })),
    setTemplate: (template: string) => filters.update((f) => ({ ...f, template })),
    templates,
    examples,
    open,
    view: (id: string) => openId.set(id),
    close: () => openId.set(null),
    device: device.asReadonly(),
    setDevice: (value: ViewerDevice) => device.set(value),
  }
}

export type GalleryApi = ReturnType<typeof useGallery>
