import { wizard } from '../../content/es'
import { useDismissible } from '../../hooks/useWizardUi'

type WizardTipProps = { storageKey: string; text: string }

/** Aviso de bienvenida del asistente. Aparece hasta que la persona lo cierra. */
export default function WizardTip({ storageKey, text }: WizardTipProps) {
  const { visible, dismiss } = useDismissible(storageKey)
  if (!visible) return null
  return (
    <div role="note" className="flex items-start gap-3 rounded-md border border-[rgba(47,91,255,0.25)] bg-[rgba(47,91,255,0.06)] p-4 animate-[rise_420ms_var(--ease-brand)_both]">
      <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-blue text-[0.85rem] font-bold text-white">
        ?
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="font-semibold text-ink">{wizard.tipTitle}</p>
        <p className="text-[0.875rem] leading-snug text-muted">{text}</p>
      </div>
      <button
        type="button"
        onClick={dismiss}
        className="shrink-0 cursor-pointer rounded-sm px-2 py-1 text-[0.8rem] font-semibold text-blue-strong hover:bg-[rgba(47,91,255,0.1)]"
      >
        {wizard.tipDismiss}
      </button>
    </div>
  )
}
