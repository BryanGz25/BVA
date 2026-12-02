import { panel } from '../../content/es'

/** Carga, error con «Reintentar» o vacío: los mismos estados en todo el panel. */
export default function PanelState({ loading, error, empty, emptyText, onRetry }: { loading: boolean; error: boolean | string; empty: boolean; emptyText: string; onRetry: () => void }) {
  if (loading) {
    return (
      <div aria-busy="true" className="grid gap-2">
        {[0, 1, 2].map((i) => (
          <span key={i} className="skeleton h-10 rounded-md" />
        ))}
      </div>
    )
  }
  if (error) {
    return (
      <div role="alert" className="flex flex-wrap items-center gap-3 rounded-md bg-[rgba(196,35,31,0.06)] p-4 text-sm text-error">
        {typeof error === 'string' ? error : panel.error}
        <button type="button" onClick={onRetry} className="cursor-pointer rounded-md border border-error px-3 py-1.5 font-semibold hover:bg-surface">
          {panel.retry}
        </button>
      </div>
    )
  }
  if (empty) return <p className="rounded-md border border-dashed border-edge p-6 text-center text-sm text-dim">{emptyText}</p>
  return null
}
