import { wizard } from '../../content/es'
import { useConfirm } from '../../hooks/useWizardUi'

type WizardFooterProps = {
  savedLabel: string
  restartLabel: string
  onRestart: () => void
  /** Marca para el recorrido guiado (data-tour). */
  tourTarget?: string
}

/** Pie del asistente: aviso de guardado y "Empezar de nuevo", que pide confirmación antes de borrar. */
export default function WizardFooter({ savedLabel, restartLabel, onRestart, tourTarget }: WizardFooterProps) {
  const { asking, ask, cancel, confirm } = useConfirm(onRestart)
  const link = 'cursor-pointer font-semibold underline underline-offset-4'
  return (
    <div data-tour={tourTarget} className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-[0.8rem] text-muted">
      {asking ? (
        <div role="alertdialog" aria-label={wizard.restartConfirm} className="flex w-full flex-wrap items-center gap-3 animate-[fade-in_200ms_ease-out_both]">
          <span className="font-semibold text-ink">{wizard.restartConfirm}</span>
          <button type="button" onClick={confirm} className={`${link} text-error`}>
            {wizard.restartYes}
          </button>
          <button type="button" onClick={cancel} className={`${link} hover:text-ink`}>
            {wizard.restartNo}
          </button>
        </div>
      ) : (
        <>
          <span>{savedLabel}</span>
          <button type="button" onClick={ask} className={`${link} hover:text-ink`}>
            {restartLabel}
          </button>
        </>
      )}
    </div>
  )
}
