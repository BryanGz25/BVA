import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { GALLERY_EXAMPLES, type GalleryExample } from '../config/gallery'
import { ALL, filterExamples, galleryTemplates, type GalleryFilters, type KindFilter } from '../utils/gallery'

export type ViewerDevice = 'computadora' | 'celular'

/**
 * Galería: filtros (tipo y rubro), ejemplos visibles y el visor en grande, que es un <dialog>
 * nativo (Esc lo cierra y el foco queda dentro mientras está abierto).
 */
export function useGallery() {
  const [filters, setFilters] = useState<GalleryFilters>({ kind: ALL, template: ALL })
  const [openId, setOpenId] = useState<string | null>(null)
  const [device, setDevice] = useState<ViewerDevice>('computadora')
  const dialogRef = useRef<HTMLDialogElement>(null)

  const examples = useMemo(() => filterExamples(filters), [filters])
  const templates = useMemo(() => galleryTemplates(), [])
  const open: GalleryExample | null = GALLERY_EXAMPLES.find((e) => e.id === openId) ?? null

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (openId && !dialog.open) dialog.showModal?.()
    if (!openId && dialog.open) dialog.close()
  }, [openId])

  const setKind = useCallback((kind: KindFilter) => setFilters((f) => ({ ...f, kind })), [])
  const setTemplate = useCallback((template: string) => setFilters((f) => ({ ...f, template })), [])
  const view = useCallback((id: string) => setOpenId(id), [])
  const close = useCallback(() => setOpenId(null), [])

  return { filters, setKind, setTemplate, templates, examples, open, view, close, device, setDevice, dialogRef }
}

export type GalleryApi = ReturnType<typeof useGallery>
