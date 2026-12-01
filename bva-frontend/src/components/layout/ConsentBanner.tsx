import { Link } from 'react-router-dom'
import { useAnalyticsConsent } from '../../hooks/useAnalyticsConsent'
import { PATHS } from '../../routing/paths'
import { NOTICE_BOX, NOTICE_LINK } from './noticeClasses'
import { legal } from '../../content/es'
import type { AnalyticsConfig } from '../../services/analyticsService'

const { notice } = legal
const BUTTON = 'inline-flex min-h-9 cursor-pointer items-center rounded-md px-3.5 font-semibold'

/**
 * Pide permiso para la analítica. Solo aparece si hay un proveedor configurado y la persona no ha
 * decidido; aceptar y rechazar tienen el mismo peso.
 */
export default function ConsentBanner({ config }: { config?: AnalyticsConfig | null }) {
  const { asking, accept, reject } = useAnalyticsConsent(config)
  if (!asking) return null
  return (
    <section aria-label={notice.label} className={NOTICE_BOX}>
      <p>{notice.consentText}</p>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={accept} className={`${BUTTON} bg-blue text-white hover:bg-blue-strong`}>
          {notice.accept}
        </button>
        <button type="button" onClick={reject} className={`${BUTTON} border border-muted-on-dark text-white hover:border-white`}>
          {notice.reject}
        </button>
        <Link to={PATHS.cookies} className={NOTICE_LINK}>
          {notice.more}
        </Link>
      </div>
    </section>
  )
}
