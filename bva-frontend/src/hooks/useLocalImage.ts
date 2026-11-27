import { useCallback, useEffect, useState, type ChangeEvent } from 'react'
import { PREVIEW_LIMITS } from '../config/blankPreview'
import { imageUpload } from '../content/es'

/**
 * Imagen elegida por la persona (logo o foto) para las vistas previas. Se lee como URL local
 * (blob:) y nunca se sube a ningún servidor. La URL se libera al cambiarla, al quitarla y al salir.
 */
export function useLocalImage() {
  const [url, setUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url)
    },
    [url],
  )

  const onFile = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError(imageUpload.notImage)
      return
    }
    if (file.size > PREVIEW_LIMITS.maxLogoBytes) {
      setError(imageUpload.tooBig)
      return
    }
    setError(null)
    setUrl(URL.createObjectURL(file))
  }, [])

  const remove = useCallback(() => {
    setUrl(null)
    setError(null)
  }, [])

  return { url, error, onFile, remove }
}

export type LocalImage = ReturnType<typeof useLocalImage>
