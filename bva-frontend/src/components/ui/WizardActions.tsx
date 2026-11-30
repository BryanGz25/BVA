import type { ReactNode } from 'react'
import Button from './Button'

type WizardActionsProps = {
  backLabel: string
  nextLabel: string
  onBack: () => void
  onNext: () => void
  canBack: boolean
  /** Oculta "Siguiente" (último paso: sus acciones van dentro del paso). */
  showNext: boolean
  /** Error del paso: se muestra en la barra para que no pase inadvertido. */
  error?: string | null
  errorId: string
  /** Información extra a la izquierda (por ejemplo, la mensualidad). */
  aside?: ReactNode
  /** Marca para el recorrido guiado (data-tour). */
  tourTarget?: string
}

/**
 * Barra de navegación del asistente, fija abajo mientras se recorre el panel: "Atrás" y
 * "Siguiente" siempre a la vista, en computadora y en celular, sin tener que bajar hasta el final.
 */
export default function WizardActions({ backLabel, nextLabel, onBack, onNext, canBack, showNext, error, errorId, aside, tourTarget }: WizardActionsProps) {
  return (
    <div data-tour={tourTarget} className="sticky bottom-0 z-20 -mx-6 -mb-6 flex flex-col gap-2 rounded-b-lg border-t border-line bg-[rgba(255,255,255,0.94)] px-6 py-3 backdrop-blur-md max-[520px]:-mx-5 max-[520px]:-mb-5 max-[520px]:px-5">
      {error && (
        <p id={errorId} role="alert" className="text-[0.85rem] font-medium text-error animate-[fade-in_200ms_ease-out_both]">
          {error}
        </p>
      )}
      <div className="flex items-center justify-between gap-3">
        {canBack ? (
          <Button variant="ghost" onClick={onBack}>
            ← {backLabel}
          </Button>
        ) : (
          <span />
        )}
        {aside}
        {showNext && (
          <Button onClick={onNext} aria-describedby={error ? errorId : undefined}>
            {nextLabel} →
          </Button>
        )}
      </div>
    </div>
  )
}
