import { useFocusOnMount } from '../../hooks/useFocusOnMount'
import { session as text } from '../../content/es'

type IdleWarningProps = { secondsLeft: number; onStay: () => void; onLeave: () => void }

/** Aviso del último minuto antes de cerrar la sesión por inactividad. */
export default function IdleWarning({ secondsLeft, onStay, onLeave }: IdleWarningProps) {
  const stayRef = useFocusOnMount<HTMLButtonElement>()
  return (
    <div className="fixed inset-0 z-[95] grid place-items-center bg-[rgba(10,10,11,0.6)] p-4 backdrop-blur-sm">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="idle-title"
        aria-describedby="idle-text"
        className="flex w-full max-w-[420px] flex-col gap-4 rounded-lg bg-white p-6 text-ink shadow-2xl animate-[rise_320ms_var(--ease-brand)_both]"
      >
        <p id="idle-title" className="font-display text-[1.25rem] font-bold">{text.warnTitle}</p>
        <p id="idle-text" className="text-muted">{text.warnText(secondsLeft)}</p>
        <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-line">
          <div className="h-full rounded-full bg-blue transition-[width] duration-1000 ease-linear" style={{ width: `${(secondsLeft / 60) * 100}%` }} />
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onLeave} className="min-h-11 cursor-pointer rounded-md border border-line px-4 font-semibold hover:bg-mist">
            {text.leave}
          </button>
          <button ref={stayRef} type="button" onClick={onStay} className="min-h-11 cursor-pointer rounded-md bg-blue px-4 font-semibold text-white hover:bg-blue-strong">
            {text.stay}
          </button>
        </div>
      </div>
    </div>
  )
}
