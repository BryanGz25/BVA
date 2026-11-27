type ShortcutCalloutProps = { hint: string; label: string; onClick: () => void }

/** Atajo dentro de un paso: un aviso corto y un botón para saltar adelante sin rellenar todo. */
export default function ShortcutCallout({ hint, label, onClick }: ShortcutCalloutProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[rgba(15,118,110,0.3)] bg-[rgba(15,118,110,0.06)] p-4 animate-[rise_420ms_var(--ease-brand)_both]">
      <p className="text-[0.85rem] leading-snug text-ink">{hint}</p>
      <button
        type="button"
        onClick={onClick}
        className="min-h-10 shrink-0 cursor-pointer rounded-md bg-success px-4 text-[0.85rem] font-semibold text-white transition-[filter,transform] duration-[160ms] hover:brightness-110 active:scale-[0.97]"
      >
        {label} →
      </button>
    </div>
  )
}
