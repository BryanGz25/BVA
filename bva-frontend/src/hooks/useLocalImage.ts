import { DestroyRef, inject, signal } from '@angular/core'
import { PREVIEW_LIMITS } from '../config/blankPreview'
import { imageUpload } from '../content/es'

/**
 * Imagen elegida por la persona (logo o foto) para las vistas previas. Se lee como URL local
 * (blob:) y nunca se sube a ningún servidor. La URL se libera al cambiarla, al quitarla y al salir.
 */
export function useLocalImage() {
  const url = signal<string | null>(null)
  const error = signal<string | null>(null)

  const release = () => {
    const current = url()
    if (current) URL.revokeObjectURL(current)
  }
  inject(DestroyRef).onDestroy(release)

  const onFile = (event: Event) => {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      error.set(imageUpload.notImage)
      return
    }
    if (file.size > PREVIEW_LIMITS.maxLogoBytes) {
      error.set(imageUpload.tooBig)
      return
    }
    error.set(null)
    release()
    url.set(URL.createObjectURL(file))
  }

  const remove = () => {
    release()
    url.set(null)
    error.set(null)
  }

  return { url: url.asReadonly(), error: error.asReadonly(), onFile, remove }
}

export type LocalImage = ReturnType<typeof useLocalImage>
