import { computed, signal } from '@angular/core'
import { useAction, useResource, type ActionState } from './useResource'
import { fetchFinance, fetchSystem, sendSmtpTest } from '../services/adminOpsService'
import { fetchCatalogAlerts, fetchMetrics } from '../services/adminInsightsService'
import { adminLive } from '../content/es'

/** Métricas del negocio para el inicio del panel de BVA. Se llama en un contexto de inyección. */
export const useAdminMetrics = () => useResource(fetchMetrics)

/** Empresas que trabajan con el catálogo vacío. */
export const useCatalogAlerts = () => useResource(fetchCatalogAlerts)

/** Finanzas: MRR, bajas y cuentas por cobrar, con la moneda elegida (CRC primero). */
export function useAdminFinance() {
  const report = useResource(fetchFinance)
  const currency = signal('CRC')
  const list = computed(() => report.data()?.currencies ?? [])
  const current = computed(() => list().find((c) => c.currency === currency()) ?? list()[0] ?? null)
  return { report, currencies: computed(() => list().map((c) => c.currency)), currency, current }
}

/** Estado del sistema y prueba de correo (le llega a quien la pide). */
export function useAdminSystem() {
  const status = useResource(fetchSystem)
  const action = useAction(adminLive.saveError)
  const sentTo = signal('')
  const testMail = async () => {
    sentTo.set('')
    let to = ''
    const ok = await action.run(async () => {
      to = (await sendSmtpTest()).to
    })
    if (ok) sentTo.set(to)
  }
  const state = computed<ActionState>(() =>
    sentTo() && action.state().status === 'ok' ? { status: 'ok', message: adminLive.system.smtpSent(sentTo()) } : action.state(),
  )
  return { status, state, busy: action.busy, testMail }
}
