import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useResource } from './useResource'
import {
  createAgentOrder,
  fetchAgentStore,
  storeAction,
  type Product,
} from '../services/agentStoreService'
import { HttpError } from '../services/httpClient'
import { agentStore as text } from '../content/es'
import { PATHS } from '../routing/paths'
export function useAgentStore(company: string, onChange: () => void) {
  const resource = useResource(fetchAgentStore)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [gatewayOff, setGatewayOff] = useState(false)
  const [selection, setSelection] = useState<{
    product: Product
    agentCode?: string
    quantity: number
  } | null>(null)
  const [accepted, setAccepted] = useState(false)
  const [confirm, setConfirm] = useState<string | null>(null)
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const testOrder =
    resource.data?.purchase.provider === 'simulated'
      ? resource.data.orders.find(
          (o) =>
            String(o.id) === params.get('pago') &&
            o.provider === 'simulated' &&
            o.status === 'pending',
        )
      : undefined
  const ask = () =>
    navigate(PATHS.contact, {
      state: {
        prefill: { message: text.contactMessage(company), business: company, offering: 'modular' },
      },
    })
  const act = async (action: () => Promise<unknown>) => {
    if (busy) return
    setBusy(true)
    setMessage('')
    try {
      await action()
      resource.reload()
      onChange()
      setConfirm(null)
      setMessage(text.saved)
    } catch (e) {
      if (
        e instanceof HttpError &&
        ['gateway_disabled', 'gateway_pending'].includes(e.code ?? '')
      ) {
        setGatewayOff(true)
        setMessage(text.contact)
      } else {
        setMessage(e instanceof HttpError && e.detail ? e.detail : text.failed)
      }
      if (e instanceof HttpError && ['terms_outdated', 'trial_used'].includes(e.code ?? '')) {
        setAccepted(false)
        resource.reload()
      }
    } finally {
      setBusy(false)
    }
  }
  const choose = (product: Product, agentCode?: string, quantity = 1) => {
    setSelection({ product, agentCode, quantity })
    setAccepted(false)
    requestAnimationFrame(() =>
      document
        .getElementById('agent-checkout')
        ?.scrollIntoView?.({ block: 'center', behavior: 'smooth' }),
    )
  }
  const buy = () =>
    act(async () => {
      if (!selection || !accepted || !resource.data) return
      const order = await createAgentOrder({
        kind: selection.product.kind,
        code: selection.product.code,
        agentCode: selection.agentCode,
        quantity: selection.quantity,
        termsAccepted: true,
        termsVersion: resource.data.termsVersion,
      })
      if (order.checkoutUrl) window.location.assign(order.checkoutUrl)
      else throw new Error(text.failed)
    })
  return {
    ...resource,
    testOrder,
    busy,
    message,
    gatewayOff,
    selection:
      selection &&
      resource.data?.products.some((p) => p.code === selection.product.code && p.isActive)
        ? {
            ...selection,
            product: resource.data.products.find((p) => p.code === selection.product.code)!,
          }
        : null,
    accepted,
    setAccepted,
    confirm,
    setConfirm,
    ask,
    choose,
    buy,
    act,
    action: (path: string, body?: unknown) => act(() => storeAction(path, body)),
  }
}
export type AgentStoreState = ReturnType<typeof useAgentStore>
