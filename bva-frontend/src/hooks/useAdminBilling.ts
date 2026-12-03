import { useCallback, useState } from 'react'
import { useAction, useResource } from './useResource'
import {
  createSubscription, fetchPayments, fetchRevenue, fetchSubscriptions, fetchTenantOptions, registerPayment, resolvePayment,
  setSubscriptionStatus, type ApiPayment, type ApiSubscription, type ListQuery,
} from '../services/adminBillingService'
import { EMPTY_SUBSCRIPTION, emptyPayment, toPayment, toSubscription, type PaymentForm, type SubscriptionForm } from '../utils/billingForm'
import { adminLive } from '../content/es'

const text = adminLive.billing

/** Lista paginada con filtro por estado. */
function useStatusList<T>(fetchPage: (q: ListQuery, signal: AbortSignal) => Promise<{ items: T[]; pages: number }>, initial: { status?: string; due?: string; tenantId?: string } = {}) {
  const { tenantId } = initial
  const [status, setStatus] = useState(initial.status ?? '')
  const [due, setDue] = useState(initial.due ?? '')
  const [page, setPage] = useState(1)
  const fetcher = useCallback((signal: AbortSignal) => fetchPage({ status, page, due, tenantId }, signal), [fetchPage, status, page, due, tenantId])
  const list = useResource(fetcher)
  const filter = useCallback((value: string) => {
    setStatus(value)
    setPage(1)
  }, [])
  const filterDue = useCallback((value: string) => {
    setDue(value)
    setPage(1)
  }, [])
  return { ...list, status, filter, due, filterDue, page, setPage, pages: list.data?.pages ?? 1 }
}

/** Suscripciones: lista, cancelar o reactivar y la que está recibiendo un pago. */
export function useAdminSubscriptions(initialDue = '', tenantId?: string, onChanged?: () => void) {
  const list = useStatusList<ApiSubscription>(fetchSubscriptions, { due: initialDue, tenantId })
  const action = useAction(adminLive.saveError)
  const [cancelling, setCancelling] = useState<ApiSubscription | null>(null)
  const [paying, setPaying] = useState<ApiSubscription | null>(null)

  const toggle = async (subscription: ApiSubscription) => {
    const next = subscription.status === 'cancelled' ? 'active' : 'cancelled'
    if (await action.run(() => setSubscriptionStatus(subscription.id, next), adminLive.saved)) {
      setCancelling(null)
      list.reload()
      onChanged?.()
    }
  }
  const paid = () => {
    setPaying(null)
    list.reload()
    onChanged?.()
  }
  return { ...list, paying, setPaying, paid, cancelling, setCancelling, toggle, state: action.state, busy: action.busy }
}

/** Alta de una suscripción. */
export function useNewSubscription(onCreated: () => void, tenantId = '') {
  const tenants = useResource(fetchTenantOptions)
  const action = useAction(adminLive.saveError)
  const [form, setForm] = useState<SubscriptionForm>({ ...EMPTY_SUBSCRIPTION, tenantId })
  const change = useCallback((key: keyof SubscriptionForm, value: string) => setForm((f) => ({ ...f, [key]: value })), [])

  const create = async () => {
    const input = toSubscription(form)
    if (typeof input === 'string') return action.fail(input)
    if (await action.run(() => createSubscription(input), text.created)) {
      setForm({ ...EMPTY_SUBSCRIPTION, tenantId })
      onCreated()
    }
  }
  return { tenants: tenants.data?.items ?? [], form, change, create, state: action.state, busy: action.busy }
}

/** Registrar un pago de una suscripción. */
export function useRegisterPayment(subscription: ApiSubscription, onSaved: () => void) {
  const action = useAction(adminLive.saveError)
  const [form, setForm] = useState<PaymentForm>(() => emptyPayment(subscription.price, new Date().toLocaleDateString('en-CA')))
  const change = useCallback(<K extends keyof PaymentForm>(key: K, value: PaymentForm[K]) => setForm((f) => ({ ...f, [key]: value })), [])

  const save = async () => {
    const input = toPayment(form)
    if (typeof input === 'string') return action.fail(input)
    if (await action.run(() => registerPayment(subscription.id, input), text.paymentSaved)) onSaved()
  }
  return { form, change, save, state: action.state, busy: action.busy }
}

/** Pagos: historial y resolución de los pendientes. */
export function useAdminPayments(initialStatus = '', tenantId?: string, onChanged?: () => void) {
  const list = useStatusList<ApiPayment>(fetchPayments, { status: initialStatus, tenantId })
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
