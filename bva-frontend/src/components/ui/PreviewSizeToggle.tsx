import { wizard } from '../../content/es'

type PreviewSizeToggleProps = { large: boolean; onToggle: () => void }

/** Botón de la vista previa en celular: amplía la página o la reduce para dejar lugar al asistente. */
export default function PreviewSizeToggle({ large, onToggle }: PreviewSizeToggleProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={large}
      className="hidden min-h-8 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-white px-3 text-[0.75rem] font-semibold text-ink shadow-sm max-[1023px]:inline-flex"
    >
      <span aria-hidden="true">{large ? '▴' : '▾'}</span>
      {large ? wizard.previewSmaller : wizard.previewBigger}
    </button>
  )
}
