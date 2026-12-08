import { useState } from 'react'
import { useWhatsappConnection } from './useWhatsappConnection'
import { adminWhatsappBase, setWhatsappService } from '../services/whatsappConnectionService'
import { adminLive } from '../content/es'

const text = adminLive.detail.whatsapp

/** /admin: BVA activa el servicio de WhatsApp de una empresa, fija su mensualidad y conecta el número. */
export function useAdminWhatsapp(tenantId: string) {
  const c = useWhatsappConnection(adminWhatsappBase(tenantId), tenantId)
  const [draft, setDraft] = useState<string | null>(null)
  const stored = c.connection ? String(Math.round(Number(c.connection.monthlyPrice))) : ''
  const price = draft ?? stored
  const priceValid = /^\d{1,7}$/.test(price.trim())

  return {
    c,
    price,
    priceValid,
    setPrice: setDraft,
    savePrice: async () => {
      if (!priceValid || c.action.busy) return
      const ok = await c.apply(() => setWhatsappService(tenantId, { monthlyPrice: Number(price) }), text.priceSaved)
      if (ok) setDraft(null)
    },
    toggle: (enabled: boolean) => c.apply(() => setWhatsappService(tenantId, { enabled }), enabled ? text.enabled : text.disabled),
  }
}
