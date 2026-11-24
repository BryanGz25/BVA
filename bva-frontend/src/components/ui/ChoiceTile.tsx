import type { ReactNode } from 'react'

type ChoiceTileProps = {
  selected: boolean
  onSelect: () => void
  children: ReactNode
  className?: string
  label?: string
}

/** Opción seleccionable del asistente (plantilla, color, letra, foto). Se anuncia como botón presionado. */
export default function ChoiceTile({ selected, onSelect, children, className = '', label }: ChoiceTileProps) {
  const tone = selected
    ? 'border-blue bg-white shadow-[0_0_0_3px_rgba(47,91,255,0.18)]'
    : 'border-line bg-white hover:border-ink'
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={label}
      onClick={onSelect}
      className={`relative cursor-pointer rounded-md border text-left transition-[border-color,box-shadow,transform] duration-[160ms] ease-brand active:scale-[0.98] ${tone} ${className}`}
    >
      {children}
      {selected && (
        <span
          aria-hidden="true"
          className="absolute top-2 right-2 grid size-5 place-items-center rounded-full bg-blue text-[0.7rem] font-bold text-white animate-[fade-in_200ms_ease-out_both]"
        >
          ✓
        </span>
      )}
    </button>
  )
}
