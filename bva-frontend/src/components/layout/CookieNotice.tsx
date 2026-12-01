import { Link } from 'react-router-dom'
import ConsentBanner from './ConsentBanner'
import { useCookieNotice } from '../../hooks/useCookieNotice'
import { ANALYTICS } from '../../config/site'
import { PATHS } from '../../routing/paths'
import { NOTICE_BOX, NOTICE_LINK } from './noticeClasses'
import { legal } from '../../content/es'

const { notice } = legal

/**
 * Aviso informativo: sin analítica el sitio solo usa almacenamiento necesario, así que se informa
 * una vez. Va a la derecha, encima del botón de WhatsApp, para no tapar los asistentes.
 */
function InfoNotice() {
  const { visible, dismiss } = useCookieNotice()
  if (!visible) return null
  return (
    <section aria-label={notice.label} className={NOTICE_BOX}>
      <p>{notice.text}</p>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={dismiss}
          className="inline-flex min-h-9 cursor-pointer items-center rounded-md bg-blue px-3.5 font-semibold text-white hover:bg-blue-strong"
        >
          {notice.ok}
        </button>
        <Link to={PATHS.cookies} onClick={dismiss} className={NOTICE_LINK}>
          {notice.more}
        </Link>
      </div>
    </section>
  )
}

/** Con analítica configurada se pide consentimiento; sin ella, solo se informa. */
export default function CookieNotice() {
  return ANALYTICS ? <ConsentBanner /> : <InfoNotice />
}
