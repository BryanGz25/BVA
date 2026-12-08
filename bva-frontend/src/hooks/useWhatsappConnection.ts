import { useCallback, useEffect, useState } from 'react'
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
export function useWhatsappConnection(base: string, tenantId?: string) {
  const fetcher = useCallback((signal: AbortSignal) => fetchConnection(base, signal), [base])
  const resource = useResource(fetcher)
  const action = useAction(text.failed)
  const [latest, setLatest] = useState<WhatsappConnection | null>(null)
  const [qr, setQr] = useState<string | null>(null)
  const [asking, setAsking] = useState(false)
  const connection = latest ?? resource.data?.connection ?? null
  const state = connection?.state

  useEffect(() => {
    if (!state || !LINKING.has(state)) return
    const controller = new AbortController()
    const tick = async () => {
      try {
        const next = (await fetchConnection(base, controller.signal)).connection
        setLatest(next)
        if (next.state === 'SCAN_QR_CODE') setQr((await fetchQr(base, controller.signal)).qr)
      } catch {
        // Un fallo pasajero no corta la vinculación: se reintenta en el siguiente ciclo.
      }
    }
    void tick()
    const timer = setInterval(() => void tick(), POLL_MS)
    return () => {
      controller.abort()
      clearInterval(timer)
    }
  }, [base, state])

  const apply = (work: () => Promise<{ connection: WhatsappConnection }>, done: string) =>
    action.run(async () => setLatest((await work()).connection), done)

  return {
    connection,
    loading: resource.loading && !connection,
    error: resource.error,
    reload: () => {
      setLatest(null)
      resource.reload()
    },
    /** El QR solo se muestra mientras WAHA lo pide. */
    qr: state === 'SCAN_QR_CODE' ? qr : null,
    action,
    asking,
    ask: () => setAsking(true),
    keep: () => setAsking(false),
    apply,
    connect: () => apply(() => startConnection(base), text.started),
    disconnect: async () => {
      await apply(() => disconnectWhatsapp(base), text.disconnected)
      setAsking(false)
    },
    setPurpose: (purpose: WhatsappPurpose) =>
      apply(() => (tenantId ? setWhatsappService(tenantId, { purpose }) : setPanelPurpose(purpose)), text.purposeSaved),
  }
}

export type WhatsappConnectionState = ReturnType<typeof useWhatsappConnection>
