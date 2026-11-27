import type { ReactNode } from 'react'
import { imageUpload } from '../../content/es'
import type { LocalImage } from '../../hooks/useLocalImage'

type ImagePickerProps = {
  image: LocalImage
  label: string
  uploadLabel: string
  replaceLabel: string
  removeLabel: string
  /** Muestra de cómo se ve (el logo o una miniatura). */
  preview?: ReactNode
}

const UPLOAD_CLASS =
  'inline-flex min-h-11 cursor-pointer items-center rounded-md border border-ink px-4 text-[0.9rem] font-semibold transition-colors duration-[160ms] ease-brand hover:bg-ink hover:text-white has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-blue has-[:focus-visible]:outline-offset-2'

/** Botón para elegir una imagen local, con su vista previa, opción de quitarla y aviso de errores. */
export default function ImagePicker({ image, label, uploadLabel, replaceLabel, removeLabel, preview }: ImagePickerProps) {
  return (
    <div className="flex flex-col gap-3">
      <span className="text-[0.9rem] font-semibold">{label}</span>
      <div className="flex flex-wrap items-center gap-4">
        {preview}
        <label className={UPLOAD_CLASS}>
          {image.url ? replaceLabel : uploadLabel}
          <input type="file" accept="image/*" onChange={image.onFile} className="sr-only" />
        </label>
        {image.url && (
          <button
            type="button"
            onClick={image.remove}
            className="cursor-pointer text-[0.9rem] font-semibold text-muted underline underline-offset-4 hover:text-ink"
          >
            {removeLabel}
          </button>
        )}
      </div>
      <p className={`text-[0.8rem] ${image.error ? 'text-error' : 'text-muted'}`} role={image.error ? 'alert' : undefined}>
        {image.error ?? imageUpload.help}
      </p>
    </div>
  )
}
