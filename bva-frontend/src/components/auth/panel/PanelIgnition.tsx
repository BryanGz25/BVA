import type { CSSProperties } from 'react'
import { Check, Lock, LockOpen } from 'lucide-react'
import PanelMain from './PanelMain'
import PanelSidebar from './PanelSidebar'
import { useSpotlight } from '../../../hooks/useSpotlight'
import { litStages, type PassView } from '../../../utils/authPass'
import { login } from '../../../content/es'

const { pass: text } = login

/** Cuánta oscuridad queda sobre el panel según las partes encendidas (0 a 3). */
const DARKNESS = ['opacity-90', 'opacity-70', 'opacity-45', 'opacity-0'] as const

const STATUS_DOT: Record<PassView['status'], string> = {
  idle: 'bg-muted-on-dark',
  ready: 'bg-(--pass)',
  sending: 'bg-(--pass) animate-pulse',
  ok: 'bg-[#4ade80]',
  error: 'bg-[#f87171]',
}

/**
 * «Su panel, encendiéndose»: una miniatura del panel de BVA apagada en la oscuridad. El mouse la
 * recorre como una linterna y cada dato que se escribe enciende una parte (marca, saludo, cifras).
 * Al enviar la cruza un barrido; si entra, se enciende entera; si falla, parpadea en rojo.
 * Repite lo que dice el formulario, por eso es decorativa para lectores de pantalla.
 */
export default function PanelIgnition({ view }: { view: PassView }) {
  const spot = useSpotlight<HTMLDivElement>()
  const { status } = view
  const lit = litStages(view)
  const ok = status === 'ok'
  const mood =
    status === 'error' ? 'animate-shake border-[#f87171]/60' : ok ? 'animate-granted border-[#4ade80]/50' : 'border-white/10'

  return (
    <div aria-hidden="true" className="flex flex-col gap-3 animate-pass-in" style={{ '--pass': view.color } as CSSProperties}>
      <div
        ref={spot.ref}
        onPointerMove={spot.onPointerMove}
        onPointerLeave={spot.onPointerLeave}
        className={`relative isolate overflow-hidden rounded-[22px] border bg-ink-soft shadow-[0_40px_120px_-40px_var(--pass)] transition-shadow duration-520 ${mood}`}
      >
        <div className="flex items-center gap-3 border-b border-white/10 bg-black/40 px-4 py-2.5">
          <span className="flex gap-1.5">
            <span className="size-2.5 rounded-full bg-white/15" />
            <span className="size-2.5 rounded-full bg-white/15" />
            <span className="size-2.5 rounded-full bg-white/15" />
          </span>
          <p className="flex min-w-0 flex-1 items-center gap-2 rounded-full bg-white/5 px-3 py-1 font-mono text-[0.75rem] text-muted-on-dark">
            {ok ? <LockOpen className="size-3.5 shrink-0 text-[#4ade80]" /> : <Lock className="size-3.5 shrink-0" />}
            <span className="truncate">
              {view.host}
              {view.host.endsWith('/') && <span className="text-white">{view.slug || text.placeholderSlug}</span>}
            </span>
            {!ok && status !== 'sending' && <span className="-ml-1.5 h-3.5 w-px bg-white animate-caret" />}
          </p>
          {view.badge && <span className="shrink-0 rounded-full bg-(--pass) px-2.5 py-1 text-[0.65rem] font-bold text-white">{view.badge}</span>}
        </div>

        <div className="relative flex gap-3 p-4 max-[560px]:p-3">
          <PanelSidebar view={view} on={lit >= 1} />
          <PanelMain view={view} lit={lit} />

          {/* Oscuridad con un hueco que sigue al mouse: deja ver el panel apagado. */}
          <span
            className={`pointer-events-none absolute inset-0 bg-ink transition-opacity duration-700 mask-[radial-gradient(circle_180px_at_var(--spot-x,50%)_var(--spot-y,45%),transparent_30%,black_100%)] ${DARKNESS[lit]}`}
          />
          {status === 'error' && <span className="pointer-events-none absolute inset-0 bg-[#f87171]/10 animate-ignite" />}
          {status === 'sending' && (
            <span className="pointer-events-none absolute inset-y-0 left-0 w-1/4 bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.16),transparent)] animate-sweep" />
          )}
          {ok && (
            <span className="pointer-events-none absolute inset-0 grid place-items-center">
              <span className="flex items-center gap-2 rounded-full bg-[#4ade80] px-4 py-2 text-[0.85rem] font-bold text-ink shadow-[0_0_40px_-4px_#4ade80] animate-rise">
                <Check className="size-4" strokeWidth={3} />
                {text.panel.on}
              </span>
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 px-1 text-[0.8rem]">
        <span className="flex items-center gap-2 font-semibold">
          <span className={`size-2 rounded-full ${STATUS_DOT[status]}`} />
          {text.states[status]}
        </span>
        <span className="text-right text-muted-on-dark max-[960px]:hidden">{text.secure}</span>
      </div>
      <p className="px-1 text-[0.75rem] text-muted-on-dark/80 max-[960px]:hidden">{text.panel.hint}</p>
    </div>
  )
}
