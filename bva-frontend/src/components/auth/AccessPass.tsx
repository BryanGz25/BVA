import type { CSSProperties } from 'react'
import { Lock, LockOpen } from 'lucide-react'
import { useTilt } from '../../hooks/useTilt'
import { passInitials, type PassView } from '../../utils/authPass'
import { login } from '../../content/es'

const { pass: text } = login

const STATUS_TONE: Record<PassView['status'], string> = {
  idle: 'bg-muted-on-dark',
  ready: 'bg-(--pass)',
  sending: 'bg-(--pass) animate-pulse',
  ok: 'bg-[#4ade80]',
  error: 'bg-[#f87171]',
}

/**
 * Tarjeta de acceso en vivo: se arma con lo que la persona escribe (dirección del panel,
 * iniciales, color del sector y avance). Al enviar la recorre un escaneo; si entra, el candado
 * se abre; si falla, tiembla. Repite lo que dice el formulario, por eso es decorativa para lectores.
 */
export default function AccessPass({ view }: { view: PassView }) {
  const tilt = useTilt<HTMLDivElement>()
  const { status } = view
  const open = status === 'ok'
  const typing = status === 'idle' || status === 'ready'
  const mood = status === 'error' ? 'animate-shake border-[#f87171]/60' : open ? 'animate-granted border-[#4ade80]/60' : 'border-white/12'
  const initials = passInitials(view.title === text.placeholderName ? '' : view.title) || '··'

  return (
    <div aria-hidden="true" className="animate-pass-in [perspective:1200px]" style={{ '--pass': view.color } as CSSProperties}>
      <div
        ref={tilt.ref}
        onPointerMove={tilt.onPointerMove}
        onPointerLeave={tilt.onPointerLeave}
        className="transition-transform duration-[160ms] ease-out [transform:rotateX(var(--tilt-x,0deg))_rotateY(var(--tilt-y,0deg))] [transform-style:preserve-3d]"
      >
        <div className={`relative isolate flex flex-col gap-6 overflow-hidden rounded-[28px] border bg-[linear-gradient(150deg,rgba(255,255,255,0.13),rgba(255,255,255,0.03))] p-6 shadow-[0_40px_120px_-40px_rgba(47,91,255,0.55)] backdrop-blur-xl max-[960px]:gap-4 max-[960px]:p-4 ${mood}`}>
          <span className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_var(--glare-x,25%)_0%,rgba(255,255,255,0.16),transparent_55%)]" />
          <span className="absolute -top-24 -right-24 -z-10 size-64 rounded-full bg-(--pass) opacity-30 blur-3xl transition-colors duration-[520ms]" />
          {status === 'sending' && (
            <span className="absolute inset-x-0 top-0 h-1/4 bg-[linear-gradient(180deg,transparent,rgba(255,255,255,0.22),transparent)] animate-scan" />
          )}

          <div className="flex items-center justify-between gap-3">
            <p className="flex min-w-0 items-center gap-2 rounded-full bg-black/35 px-3 py-1.5 font-mono text-[0.8rem] text-muted-on-dark">
              {open ? <LockOpen className="size-3.5 shrink-0 text-[#4ade80]" /> : <Lock className="size-3.5 shrink-0" />}
              <span className="truncate">
                {view.host}
                {view.host.endsWith('/') && <span className="text-white">{view.slug || text.placeholderSlug}</span>}
              </span>
              {typing && <span className="-ml-1.5 h-3.5 w-px bg-white animate-caret" />}
            </p>
            {view.badge && <span className="shrink-0 rounded-full bg-(--pass) px-2.5 py-1 text-[0.7rem] font-bold text-white transition-colors duration-[520ms]">{view.badge}</span>}
          </div>

          <div className="flex items-center gap-4">
            <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-[linear-gradient(140deg,var(--pass),rgba(10,10,11,0.6))] font-display text-xl font-bold text-white shadow-[0_12px_30px_-10px_var(--pass)] transition-[background-color,box-shadow] duration-[520ms] max-[960px]:size-12 max-[960px]:text-base">
              {initials}
            </span>
            <div className="flex min-w-0 flex-col gap-1">
              <p key={view.title} className="truncate font-display text-2xl font-bold animate-[fade-in_240ms_ease-out_both] max-[960px]:text-lg">{view.title}</p>
              <p className="truncate text-[0.875rem] text-muted-on-dark">{view.person}</p>
            </div>
          </div>

          <div className="flex flex-col gap-2 max-[960px]:hidden">
            <div className="flex gap-1.5">
              {Array.from({ length: view.total }, (_, i) => (
                <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors duration-[520ms] ${i < view.filled ? 'bg-(--pass)' : 'bg-white/12'}`} />
              ))}
            </div>
            <p className="text-[0.75rem] text-muted-on-dark">{text.progress(view.filled, view.total)}</p>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-4 text-[0.8rem] max-[960px]:pt-3">
            <span className="flex items-center gap-2 font-semibold">
              <span className={`size-2 rounded-full ${STATUS_TONE[status]}`} />
              {text.states[status]}
            </span>
            <span className="text-right text-muted-on-dark max-[960px]:hidden">{text.secure}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
