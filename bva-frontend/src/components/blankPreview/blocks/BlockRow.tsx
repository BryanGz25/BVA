import type { ReactNode } from 'react'
import { BLOCKS, type BlankBlockId } from '../../../config/blocks'
import { blocks as text } from '../../../content/es'

type BlockRowProps = {
  id: BlankBlockId
  on: boolean
  /** El plan actual incluye el bloque. */
  allowed: boolean
  /** Nombre del plan que lo incluye (para el candado). */
  planName: string
  canUp: boolean
  canDown: boolean
  /** El editor de textos está abierto. */
  editing: boolean
  /** Contenido propio (no el de ejemplo). */
  custom: boolean
  onToggle: () => void
  onMove: (dir: -1 | 1) => void
  /** Sin esta acción, el candado solo informa (p. ej. en el panel de administración). */
  onUpgrade?: () => void
  /** Botón de la derecha: «Editar textos» o «Ir al paso». */
  action?: { label: string; onClick: () => void }
  children?: ReactNode
}

const ICON_BTN =
  'grid size-9 cursor-pointer place-items-center rounded-sm border border-line bg-white text-[0.9rem] hover:border-ink disabled:cursor-not-allowed disabled:opacity-30'

/** Una sección en la lista del paso «Secciones»: orden, visibilidad, plan y edición. */
export default function BlockRow(p: BlockRowProps) {
  const { name, text: hint } = text.items[p.id]
  const fixed = Boolean(BLOCKS[p.id].fixed)
  const visible = p.on && p.allowed
  return (
    <li
      className={`flex flex-col gap-3 rounded-md border p-3.5 transition-[border-color,background-color,opacity] duration-[200ms] ${p.editing ? 'border-blue bg-[rgba(47,91,255,0.04)]' : 'border-line bg-white'} ${visible ? '' : 'opacity-75'}`}
    >
      <div className="flex items-start gap-3">
        <div className="flex shrink-0 flex-col gap-1">
          <button type="button" className={ICON_BTN} onClick={() => p.onMove(-1)} disabled={!p.canUp} aria-label={text.up(name)}>
            <span aria-hidden="true">↑</span>
          </button>
          <button type="button" className={ICON_BTN} onClick={() => p.onMove(1)} disabled={!p.canDown} aria-label={text.down(name)}>
            <span aria-hidden="true">↓</span>
          </button>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="flex flex-wrap items-center gap-2 font-semibold">
            {name}
            {fixed && <span className="rounded-full bg-mist px-2 py-0.5 text-[0.7rem] font-semibold text-muted">{text.fixed}</span>}
            {p.custom && <span className="rounded-full bg-[rgba(15,118,110,0.1)] px-2 py-0.5 text-[0.7rem] font-semibold text-success">{text.own}</span>}
            {!p.allowed && <span className="rounded-full bg-ink px-2 py-0.5 text-[0.7rem] font-semibold text-white">🔒 {text.locked(p.planName)}</span>}
          </p>
          <p className="text-[0.82rem] leading-snug text-muted">{hint}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            {!p.allowed ? (
              p.onUpgrade && <button type="button" onClick={p.onUpgrade} className="min-h-9 cursor-pointer rounded-md border border-ink px-3 text-[0.8rem] font-semibold hover:bg-ink hover:text-white">
                {text.upgrade(p.planName)}
              </button>
            ) : (
              p.on && p.action && (
                <button type="button" onClick={p.action.onClick} aria-expanded={p.editing} className="min-h-9 cursor-pointer rounded-md border border-line px-3 text-[0.8rem] font-semibold hover:border-ink">
                  {p.action.label}
                </button>
              )
            )}
          </div>
        </div>
        {!fixed && p.allowed && (
          <button
            type="button"
            role="switch"
            aria-checked={p.on}
            aria-label={`${p.on ? text.hide : text.show}: ${name}`}
            onClick={p.onToggle}
            className={`relative mt-1 h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors duration-[200ms] ${p.on ? 'bg-blue' : 'bg-[#a1a1aa]'}`}
          >
            <span aria-hidden="true" className={`absolute top-1 size-5 rounded-full bg-white shadow transition-[left] duration-[200ms] ease-brand ${p.on ? 'left-6' : 'left-1'}`} />
          </button>
        )}
      </div>
      {p.children}
    </li>
  )
}
