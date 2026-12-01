import type { ReactNode } from 'react'
import StatusMessage from '../ui/StatusMessage'
import type { ActionState } from '../../hooks/useResource'
import { adminLive } from '../../content/es'

/** Piezas compartidas por las secciones del panel conectadas al servidor. */
export const BTN =
  'min-h-9 cursor-pointer rounded-md border px-3 text-xs font-semibold transition-colors disabled:cursor-progress disabled:opacity-50'
export const BTN_LINE = `${BTN} border-line bg-white text-ink hover:border-ink`
export const BTN_MAIN = `${BTN} border-blue bg-blue text-white hover:bg-blue-strong`
export const INPUT = 'min-h-10 rounded-md border border-line bg-white px-3 text-sm font-normal text-ink focus-visible:border-blue'

export const formatDay = (iso: string) =>
  new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso))
export const formatMoment = (iso: string) =>
  new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso))

/** Resultado de la última acción, anunciado a lectores de pantalla. */
export function Feedback({ state }: { state: ActionState }) {
  return (
    <div className="flex empty:hidden">
      {state.message && <StatusMessage tone={state.status === 'error' ? 'error' : 'ok'}>{state.message}</StatusMessage>}
    </div>
  )
}

/** Anterior / siguiente; no se muestra si hay una sola página. */
export function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (p: number) => void }) {
  if (pages <= 1) return null
  return (
    <nav aria-label={adminLive.page(page, pages)} className="mt-4 flex items-center justify-between gap-3 text-sm text-muted">
      <button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)} className={BTN_LINE}>
        ← {adminLive.prev}
      </button>
      <span>{adminLive.page(page, pages)}</span>
      <button type="button" disabled={page >= pages} onClick={() => onPage(page + 1)} className={BTN_LINE}>
        {adminLive.next} →
      </button>
    </nav>
  )
}

/** Lista desplegable con etiqueta visible. */
export function SelectField({ label, value, onChange, children, disabled }: {
  label: string
  value: string
  onChange: (value: string) => void
  children: ReactNode
  disabled?: boolean
}) {
  return (
    <label className="flex flex-col gap-1 text-xs font-semibold">
      {label}
      <select value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} className={INPUT}>
        {children}
      </select>
    </label>
  )
}

/** Campo de una línea con etiqueta visible. */
export function InputField({ label, value, onChange, type = 'text', error }: {
  label: string
  value: string
  onChange: (value: string) => void
  type?: string
  error?: string
}) {
  return (
    <label className="flex flex-col gap-1 text-xs font-semibold">
      {label}
      <input type={type} value={value} aria-invalid={Boolean(error)} onChange={(e) => onChange(e.target.value)} className={INPUT} />
      {error && <span role="alert" className="font-normal text-error">{error}</span>}
    </label>
  )
}
