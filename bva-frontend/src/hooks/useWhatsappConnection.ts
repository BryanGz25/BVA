import { computed, effect, signal } from '@angular/core'
import { useAction, useResource } from './useResource'
import {
  disconnectWhatsapp, fetchConnection, fetchQr, setPanelPurpose, setWhatsappService, startConnection,
  type WhatsappConnection, type WhatsappPurpose,
} from '../services/whatsappConnectionService'
import { panel } from '../content/es'

const text = panel.whatsapp.connection
/** Mientras se vincula el teléfono se relee el estado y el QR, que WAHA renueva cada pocos segundos. */
const POLL_MS = 4000
const LINKING = new Set(['STARTING', 'SCAN_QR_CODE'])

/**
 * Número de WhatsApp de una empresa: estado, QR, conectar, desconectar y función del bot.
 * `base` es la ruta del panel o la de /admin; `tenantId` solo viene desde /admin.
 */
export function useWhatsappConnection(base: () => string, tenantId?: () => string | undefined) {
  const resource = useResource((signal) => fetchConnection(base(), signal))
  const action = useAction(text.failed)
  const latest = signal<WhatsappConnection | null>(null)
  const qr = signal<string | null>(null)
  const asking = signal(false)
  const connection = computed(() => latest() ?? resource.data()?.connection ?? null)
  const state = computed(() => connection()?.state)

  effect((onCleanup) => {
    const current = state()
    const path = base()
    if (!current || !LINKING.has(current)) return
    const controller = new AbortController()
    const tick = async () => {
      try {
        const next = (await fetchConnection(path, controller.signal)).connection
        latest.set(next)
        if (next.state === 'SCAN_QR_CODE') qr.set((await fetchQr(path, controller.signal)).qr)
      } catch {
        // Un fallo pasajero no corta la vinculación: se reintenta en el siguiente ciclo.
      }
    }
    void tick()
    const timer = setInterval(() => void tick(), POLL_MS)
    onCleanup(() => {
      controller.abort()
      clearInterval(timer)
    })
  })

  const apply = (work: () => Promise<{ connection: WhatsappConnection }>, done: string) =>
    action.run(async () => latest.set((await work()).connection), done)

  return {
    connection,
    loading: computed(() => resource.loading() && !connection()),
    error: resource.error,
    reload: () => {
      latest.set(null)
      resource.reload()
    },
    /** El QR solo se muestra mientras WAHA lo pide. */
    qr: computed(() => (state() === 'SCAN_QR_CODE' ? qr() : null)),
    action,
    asking: asking.asReadonly(),
    ask: () => asking.set(true),
    keep: () => asking.set(false),
    apply,
    connect: () => apply(() => startConnection(base()), text.started),
    disconnect: async () => {
      await apply(() => disconnectWhatsapp(base()), text.disconnected)
      asking.set(false)
    },
    setPurpose: (purpose: WhatsappPurpose) => {
      const id = tenantId?.()
      return apply(() => (id ? setWhatsappService(id, { purpose }) : setPanelPurpose(purpose)), text.purposeSaved)
    },
  }
}

export type WhatsappConnectionState = ReturnType<typeof useWhatsappConnection>
