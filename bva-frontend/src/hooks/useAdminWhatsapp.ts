import { computed, signal } from '@angular/core'
import { useWhatsappConnection } from './useWhatsappConnection'
import { adminWhatsappBase, setWhatsappService } from '../services/whatsappConnectionService'
import { adminLive } from '../content/es'

const text = adminLive.detail.whatsapp

/** /admin: BVA activa el servicio de WhatsApp de una empresa, fija su mensualidad y conecta el número. */
export function useAdminWhatsapp(tenantId: () => string) {
  const c = useWhatsappConnection(() => adminWhatsappBase(tenantId()), tenantId)
  const draft = signal<string | null>(null)
  const stored = computed(() => (c.connection() ? String(Math.round(Number(c.connection()!.monthlyPrice))) : ''))
  const price = computed(() => draft() ?? stored())
  const priceValid = computed(() => /^\d{1,7}$/.test(price().trim()))

  return {
    c,
    price,
    priceValid,
    setPrice: (v: string) => draft.set(v),
    savePrice: async () => {
      if (!priceValid() || c.action.busy()) return
      const ok = await c.apply(() => setWhatsappService(tenantId(), { monthlyPrice: Number(price()) }), text.priceSaved)
      if (ok) draft.set(null)
    },
    toggle: (enabled: boolean) => c.apply(() => setWhatsappService(tenantId(), { enabled }), enabled ? text.enabled : text.disabled),
  }
}
