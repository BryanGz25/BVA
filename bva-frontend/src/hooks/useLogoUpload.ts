import { useCallback, useEffect, useState, type ChangeEvent } from 'react'
import { PREVIEW_LIMITS } from '../config/blankPreview'
import { blankPreview } from '../content/es'

/**
 * Logo de la vista previa: se lee como URL local (blob:) y nunca se sube a ningún servidor.
 * La URL se libera al cambiarla, al quitarla y al salir de la página.
 */
export function useLogoUpload() {
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => () => {
    if (logoUrl) URL.revokeObjectURL(logoUrl)
  }, [logoUrl])

  const onFile = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError(blankPreview.fields.logoNotImage)
      return
    }
    if (file.size > PREVIEW_LIMITS.maxLogoBytes) {
      setError(blankPreview.fields.logoTooBig)
      return
    }
    setError(null)
    setLogoUrl(URL.createObjectURL(file))
  }, [])

  const removeLogo = useCallback(() => {
    setLogoUrl(null)
    setError(null)
  }, [])

  return { logoUrl, error, onFile, removeLogo }
}
