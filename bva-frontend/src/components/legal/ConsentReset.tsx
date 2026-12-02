import Button from '../ui/Button'
import { resetConsent } from '../../hooks/useAnalyticsConsent'
import { ANALYTICS } from '../../config/site'
import { legal } from '../../content/es'

/** Permite cambiar la decisión sobre la analítica (solo si hay un proveedor configurado). */
export default function ConsentReset() {
  if (!ANALYTICS) return null
  return (
    <Button variant="secondary" onClick={resetConsent} className="mt-4 self-start">
      {legal.notice.change}
    </Button>
  )
}
