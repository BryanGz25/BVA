import { useCallback, useEffect, useState } from 'react'

export type PreviewView = 'pagina' | 'panel'
export type PreviewDevice = 'computadora' | 'celular'

/**
 * Controles de la vista de la página de una empresa en el panel: qué se ve (la página pública o
 * el panel del cliente), en qué dispositivo y si está en pantalla completa (Esc la cierra).
 */
export function useSitePreviewControls() {
  const [view, setView] = useState<PreviewView>('pagina')
  const [device, setDevice] = useState<PreviewDevice>('computadora')
  const [full, setFull] = useState(false)

  useEffect(() => {
    if (!full) return undefined
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFull(false)
    }
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = overflow
      window.removeEventListener('keydown', onKey)
    }
  }, [full])

  const openFull = useCallback(() => setFull(true), [])
  const closeFull = useCallback(() => setFull(false), [])

  return { view, setView, device, setDevice, full, openFull, closeFull }
}
