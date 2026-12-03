/** Cómo se muestra el cobro de una empresa en la lista y en su ficha. */
import type { TenantBilling } from '../services/adminTenantService'
import { adminLive } from '../content/es'
import { formatDay } from './adminDates'

const { companies, billing } = adminLive

export function tenantBillingView({ subscription, pendingPayments }: TenantBilling) {
  const label = companies.billing
  if (!subscription) return { plan: '—', due: '—', state: pendingPayments ? label.pending : label.none }
  const state = subscription.due ? label[subscription.due] : pendingPayments ? label.pending : label.ok
  return {
    plan: `${billing.plans[subscription.plan]} · ${billing.cycles[subscription.billingCycle]}`,
    due: formatDay(`${subscription.currentPeriodEnd}T12:00:00`),
    state,
  }
}
