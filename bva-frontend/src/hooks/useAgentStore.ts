import { computed, effect, signal, untracked } from '@angular/core'
import { useResource } from './useResource'
import { useNavigate, useSearchParams } from './useRouter'
import { confirmAgentOrder, createAgentOrder, fetchAgentStore, storeAction, type GatewayName, type Product } from '../services/agentStoreService'
import { HttpError } from '../services/httpClient'
import { agentStore as text } from '../content/es'
import { PATHS } from '../routing/paths'
import { usd } from '../utils/agentStore'

type Selection = { product: Product; agentCode?: string; quantity: number }

export function useAgentStore(company: () => string, onChange: () => void) {
  const resource = useResource(fetchAgentStore)
  const busy = signal(false)
  const message = signal('')
  const gatewayOff = signal(false)
  const picked = signal<Selection | null>(null)
  const trialCode = signal('')
  const accepted = signal(false)
  const confirm = signal<string | null>(null)
  const chosen = signal<GatewayName | null>(null)
  const confirming = signal(false)
  const navigate = useNavigate()
  const search = useSearchParams()

  const trialProducts = computed(
    () =>
      resource.data()?.products.filter(
        (p) => p.kind === 'agent' && p.isActive && !resource.data()?.licensed.some((l) => l.code === p.code),
      ) ?? [],
  )
  const trialAgent = computed(
    () => trialProducts().find((p) => p.code === trialCode())?.code ?? trialProducts()[0]?.code ?? '',
  )
  const testOrder = computed(() => {
    const data = resource.data()
    return data?.purchase.provider === 'simulated'
      ? data.orders.find((o) => String(o.id) === search.params().get('pago') && o.provider === 'simulated' && o.status === 'pending')
      : undefined
  })
  const selection = computed(() => {
    const s = picked()
    const data = resource.data()
    if (!s || !data?.products.some((p) => p.code === s.product.code && p.isActive)) return null
    return { ...s, product: data.products.find((p) => p.code === s.product.code)! }
  })

  /** Formas de pago disponibles y la elegida (la principal si no eligió). */
  const methods = computed(() => resource.data()?.purchase.providers ?? [])
  const method = computed(() => methods().find((m) => m.name === chosen())?.name ?? methods()[0]?.name ?? null)
  /** Lo que cobraría PayPal en dólares por la selección actual. */
  const usdTotal = computed(() => {
    const s = selection()
    const rate = resource.data()?.purchase.crcPerUsd
    return s && rate && method() === 'paypal' ? usd(Number(s.product.total) * s.quantity, rate) : null
  })

  const ask = () =>
    void navigate(PATHS.contact, {
      state: { prefill: { message: text.contactMessage(company()), business: company(), offering: 'modular' } },
    })

  const act = async (action: () => Promise<unknown>) => {
    if (busy()) return
    busy.set(true)
    message.set('')
    try {
      await action()
      resource.reload()
      onChange()
      confirm.set(null)
      message.set(text.saved)
    } catch (e) {
      if (e instanceof HttpError && ['gateway_disabled', 'gateway_pending'].includes(e.code ?? '')) {
        gatewayOff.set(true)
        message.set(text.contact)
      } else {
        message.set(e instanceof HttpError && e.detail ? e.detail : text.failed)
      }
      if (e instanceof HttpError && ['terms_outdated', 'trial_used'].includes(e.code ?? '')) {
        accepted.set(false)
        resource.reload()
      }
    } finally {
      busy.set(false)
    }
  }

  const choose = (product: Product, agentCode?: string, quantity = 1) => {
    picked.set({ product, agentCode, quantity })
    accepted.set(false)
    requestAnimationFrame(() => {
      document.getElementById('agent-checkout')?.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
      document.getElementById('agent-checkout-terms')?.focus({ preventScroll: true })
    })
  }

  const buy = () =>
    act(async () => {
      const s = picked()
      const data = resource.data()
      if (!s || !accepted() || !data) return
      const order = await createAgentOrder({
        kind: s.product.kind,
        code: s.product.code,
        agentCode: s.agentCode,
        quantity: s.quantity,
        termsAccepted: true,
        termsVersion: data.termsVersion,
        provider: method() ?? undefined,
      })
      if (order.checkoutUrl) window.location.assign(order.checkoutUrl)
      else throw new Error(text.failed)
    })

  const clearReturn = () => {
    const next = new URLSearchParams(search.params())
    next.delete('pago')
    next.delete('token')
    next.delete('PayerID')
    next.delete('subscription_id')
    next.delete('ba_token')
    next.set('tab', 'agentes')
    search.set(next, { replace: true })
  }

  // Volvió de PayPal (?pago=<compra>): el servidor le pregunta a PayPal, por si el aviso aún no llegó.
  let checked = ''
  effect(() => {
    const data = resource.data()
    const id = search.params().get('pago')
    if (!data || !id || checked === id) return
    const order = data.orders.find((o) => String(o.id) === id && o.provider === 'paypal' && o.status === 'pending')
    if (!order) return
    checked = id
    untracked(() => {
      confirming.set(true)
      void act(async () => {
        try {
          await confirmAgentOrder(order.id)
        } finally {
          confirming.set(false)
        }
        clearReturn()
      })
    })
  })

  return {
    ...resource,
    methods,
    method,
    setMethod: (name: GatewayName) => chosen.set(name),
    usdTotal,
    confirming: confirming.asReadonly(),
    testOrder,
    trialProducts,
    trialAgent,
    setTrialCode: (code: string) => trialCode.set(code),
    simulate: (outcome: 'paid' | 'failed') =>
      act(async () => {
        const order = testOrder()
        if (!order) return
        await storeAction(`orders/${order.id}/simulate`, { outcome })
        const next = new URLSearchParams(search.params())
        next.delete('pago')
        next.set('tab', 'agentes')
        search.set(next, { replace: true })
      }),
    busy: busy.asReadonly(),
    message: message.asReadonly(),
    gatewayOff: gatewayOff.asReadonly(),
    selection,
    accepted,
    confirm: confirm.asReadonly(),
    setConfirm: (id: string | null) => confirm.set(id),
    ask,
    choose,
    buy,
    act,
    action: (path: string, body?: unknown) => act(() => storeAction(path, body)),
  }
}

export type AgentStoreState = ReturnType<typeof useAgentStore>
