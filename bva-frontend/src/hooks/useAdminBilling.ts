import { computed, linkedSignal } from '@angular/core'
import { signal } from '@angular/core'
import { useAction, useResource } from './useResource'
import {
  createSubscription, fetchPayments, fetchRevenue, fetchSubscriptions, fetchTenantOptions, registerPayment, resolvePayment,
  setSubscriptionStatus, type ApiPayment, type ApiSubscription, type ListQuery,
} from '../services/adminBillingService'
import { EMPTY_SUBSCRIPTION, emptyPayment, toPayment, toSubscription, type PaymentForm, type SubscriptionForm } from '../utils/billingForm'
import { adminLive } from '../content/es'

const text = adminLive.billing

/** Lista paginada con filtro por estado. Se llama en un contexto de inyección. */
function useStatusList<T>(
  fetchPage: (q: ListQuery, signal: AbortSignal) => Promise<{ items: T[]; pages: number }>,
  initial: () => { status?: string; due?: string; tenantId?: string },
) {
  const status = linkedSignal(() => initial().status ?? '')
  const due = linkedSignal(() => initial().due ?? '')
  const page = signal(1)
  const list = useResource((abort) => fetchPage({ status: status(), page: page(), due: due(), tenantId: initial().tenantId }, abort))
  const filter = (value: string) => {
    status.set(value)
    page.set(1)
  }
  const filterDue = (value: string) => {
    due.set(value)
    page.set(1)
  }
  return { ...list, status, filter, due, filterDue, page, setPage: (p: number) => page.set(p), pages: computed(() => list.data()?.pages ?? 1) }
}

/** Suscripciones: lista, cancelar o reactivar y la que está recibiendo un pago. */
export function useAdminSubscriptions(initialDue: () => string | undefined, tenantId: () => string | undefined, onChanged?: () => void) {
  const list = useStatusList<ApiSubscription>(fetchSubscriptions, () => ({ due: initialDue() ?? '', tenantId: tenantId() }))
  const action = useAction(adminLive.saveError)
  const cancelling = signal<ApiSubscription | null>(null)
  const paying = signal<ApiSubscription | null>(null)

  const toggle = async (subscription: ApiSubscription) => {
    const next = subscription.status === 'cancelled' ? 'active' : 'cancelled'
    if (await action.run(() => setSubscriptionStatus(subscription.id, next), adminLive.saved)) {
      cancelling.set(null)
      list.reload()
      onChanged?.()
    }
  }
  const paid = () => {
    paying.set(null)
    list.reload()
    onChanged?.()
  }
  return { ...list, paying, setPaying: (s: ApiSubscription | null) => paying.set(s), paid, cancelling, setCancelling: (s: ApiSubscription | null) => cancelling.set(s), toggle, state: action.state, busy: action.busy }
}

/** Alta de una suscripción. */
export function useNewSubscription(onCreated: () => void, tenantId: () => string | undefined) {
  const tenants = useResource(fetchTenantOptions)
  const action = useAction(adminLive.saveError)
  const form = linkedSignal<SubscriptionForm>(() => ({ ...EMPTY_SUBSCRIPTION, tenantId: tenantId() ?? '' }))
  const change = (key: keyof SubscriptionForm, value: string) => form.update((f) => ({ ...f, [key]: value }))

  const create = async () => {
    const input = toSubscription(form())
    if (typeof input === 'string') return action.fail(input)
    if (await action.run(() => createSubscription(input), text.created)) {
      form.set({ ...EMPTY_SUBSCRIPTION, tenantId: tenantId() ?? '' })
      onCreated()
    }
  }
  return { tenants: computed(() => tenants.data()?.items ?? []), form, change, create, state: action.state, busy: action.busy }
}

/** Registrar un pago de una suscripción. */
export function useRegisterPayment(subscription: () => ApiSubscription, onSaved: () => void) {
  const action = useAction(adminLive.saveError)
  const form = linkedSignal<PaymentForm>(() => emptyPayment(subscription().price, new Date().toLocaleDateString('en-CA')))
  const change = <K extends keyof PaymentForm>(key: K, value: PaymentForm[K]) => form.update((f) => ({ ...f, [key]: value }))

  const save = async () => {
    const input = toPayment(form())
    if (typeof input === 'string') return action.fail(input)
    if (await action.run(() => registerPayment(subscription().id, input), text.paymentSaved)) onSaved()
  }
  return { form, change, save, state: action.state, busy: action.busy }
}

/** Pagos: historial y resolución de los pendientes. */
export function useAdminPayments(initialStatus: () => string | undefined, tenantId: () => string | undefined, onChanged?: () => void) {
  const list = useStatusList<ApiPayment>(fetchPayments, () => ({ status: initialStatus() ?? '', tenantId: tenantId() }))
  const action = useAction(adminLive.saveError)
  const resolve = async (payment: ApiPayment, status: 'paid' | 'rejected', renew = false) => {
    if (await action.run(() => resolvePayment(payment.id, status, renew), adminLive.saved)) {
      list.reload()
      onChanged?.()
    }
  }
  return { ...list, resolve, state: action.state, busy: action.busy }
}

export const useAdminRevenue = () => useResource(fetchRevenue)
