import { DestroyRef, inject, signal } from '@angular/core'
import { SUBSCRIPTION_INACTIVE_EVENT } from '../services/httpClient'
import { IS_BROWSER } from '../utils/browser'

export function useSubscriptionNotice() {
  const inactive = signal(false)
  const show = () => inactive.set(true)
  if (IS_BROWSER) {
    window.addEventListener(SUBSCRIPTION_INACTIVE_EVENT, show)
    inject(DestroyRef).onDestroy(() => window.removeEventListener(SUBSCRIPTION_INACTIVE_EVENT, show))
  }
  return inactive.asReadonly()
}
