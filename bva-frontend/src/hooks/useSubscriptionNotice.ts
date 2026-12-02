import { useEffect, useState } from 'react'
import { SUBSCRIPTION_INACTIVE_EVENT } from '../services/httpClient'

export function useSubscriptionNotice() {
  const [inactive, setInactive] = useState(false)
  useEffect(() => {
    const show = () => setInactive(true)
    window.addEventListener(SUBSCRIPTION_INACTIVE_EVENT, show)
    return () => window.removeEventListener(SUBSCRIPTION_INACTIVE_EVENT, show)
  }, [])
  return inactive
}
