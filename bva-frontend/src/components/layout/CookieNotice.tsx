import { Link } from 'react-router-dom'
import { useCookieNotice } from '../../hooks/useCookieNotice'
import { PATHS } from '../../routing/paths'
import { legal } from '../../content/es'

const { notice } = legal

/**
 * Aviso informativo de cookies. El sitio solo usa almacenamiento necesario, así que no hay nada
 * que aceptar o rechazar: se informa una vez. Va a la derecha, encima del botón de WhatsApp,
 * para no tapar los botones de los asistentes.
 */
export default function CookieNotice() {
  const { visible, dismiss } = useCookieNotice()
  if (!visible) return null
  return (
    <section
      aria-label={notice.label}
      className="fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[calc(max(1rem,env(safe-area-inset-bottom))+5rem)] z-[60] flex max-w-[340px] flex-col gap-2.5 rounded-lg border border-line-dark bg-ink p-4 text-[0.8rem] leading-snug text-white shadow-[0_24px_60px_-20px_rgba(0,0,0,0.6)] animate-[rise_420ms_var(--ease-brand)_both] max-[520px]:left-4 max-[520px]:max-w-none"
    >
      <p>{notice.text}</p>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={dismiss}
          className="inline-flex min-h-9 cursor-pointer items-center rounded-md bg-blue px-3.5 font-semibold text-white hover:bg-blue-strong"
        >
          {notice.ok}
        </button>
        <Link
          to={PATHS.cookies}
          onClick={dismiss}
          className="inline-flex min-h-9 items-center text-white underline decoration-line-dark underline-offset-4 hover:decoration-blue-soft"
        >
          {notice.more}
        </Link>
      </div>
    </section>
  )
}
