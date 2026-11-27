import { useCallback, useMemo, useState } from 'react'
import {
  DEMO_BLOCKS,
  DEMO_TENANTS,
  type DemoTenant,
  type ModuleKey,
  type TenantStatus,
} from '../config/adminDemo'
import { BUSINESS_TEMPLATE } from '../config/chooser'
import { admin } from '../content/es'
import {
  addDays,
  adminStats,
  buildPayments,
  createTenant,
  todayIso,
  type NewCompanyInput,
  type Payment,
} from '../utils/adminBilling'

/**
 * Estado del panel: pestaña activa, empresas (módulos, plan, forma de pago y estado), pagos,
 * empresa abierta en detalle y bloqueos liberados. Todo con datos de ejemplo mientras la API
 * no esté conectada.
 */
export function useAdminPanel() {
  const today = useMemo(todayIso, [])
  const [tab, setTabState] = useState('overview')
  const [tenants, setTenants] = useState<DemoTenant[]>(DEMO_TENANTS)
  const [payments, setPayments] = useState<Payment[]>(() => buildPayments(DEMO_TENANTS, today))
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [released, setReleased] = useState<number[]>([])

  const update = useCallback((id: number, change: (t: DemoTenant) => DemoTenant) => {
    setTenants((list) => list.map((t) => (t.id === id ? change(t) : t)))
  }, [])

  const setTab = useCallback((id: string) => {
    setTabState(id)
    setSelectedId(null)
  }, [])

  const toggleModule = useCallback(
    (tenantId: number, key: ModuleKey) =>
      update(tenantId, (t) => ({
        ...t,
        modules: t.modules.includes(key) ? t.modules.filter((m) => m !== key) : [...t.modules, key],
      })),
    [update],
  )

  const setStatus = useCallback(
    (id: number, status: TenantStatus) => update(id, (t) => ({ ...t, status })),
    [update],
  )
  const setPlan = useCallback(
    (id: number, plan: string) => update(id, (t) => ({ ...t, plan })),
    [update],
  )
  const toggleBilling = useCallback(
    (id: number) =>
      update(id, (t) => ({ ...t, billing: t.billing === 'anual' ? 'mensual' : 'anual' })),
    [update],
  )

  /** Cambia el diseño de la página de una empresa (estilo, color o letra). */
  const setDesign = useCallback(
    (id: number, design: Partial<DemoTenant['site']>) =>
      update(id, (t) => ({ ...t, site: { ...t.site, ...design } })),
    [update],
  )

  const addCompany = useCallback(
    (input: NewCompanyInput) => {
      const id = Math.max(0, ...tenants.map((t) => t.id)) + 1
      const tenant = createTenant(
        input,
        id,
        today,
        BUSINESS_TEMPLATE[input.business] ?? BUSINESS_TEMPLATE.otro,
      )
      setTenants((list) => [tenant, ...list])
      setNotice(admin.newCompany.created(tenant.name))
      setSelectedId(id)
    },
    [tenants, today],
  )

  /** Marca un cobro como pagado y, si era el del ciclo actual, corre el próximo cobro. */
  const markPaid = useCallback(
    (paymentId: number) => {
      const payment = payments.find((p) => p.id === paymentId)
      if (!payment) return
      setPayments((list) => list.map((p) => (p.id === paymentId ? { ...p, status: 'Pagado' } : p)))
      update(payment.tenantId, (t) =>
        t.nextCharge === payment.date
          ? {
              ...t,
              status: 'Activa',
              nextCharge: addDays(t.nextCharge, t.billing === 'anual' ? 365 : 30),
            }
          : t,
      )
    },
    [payments, update],
  )

  const release = (id: number) => setReleased((list) => [...list, id])
  const blocks = DEMO_BLOCKS.filter((b) => !released.includes(b.id))
  const stats = useMemo(() => adminStats(tenants, payments), [tenants, payments])
  const selected = tenants.find((t) => t.id === selectedId) ?? null

  return {
    tab,
    setTab,
    today,
    tenants,
    toggleModule,
    setStatus,
    setPlan,
    toggleBilling,
    setDesign,
    addCompany,
    payments,
    markPaid,
    selected,
    select: setSelectedId,
    notice,
    clearNotice: () => setNotice(null),
    stats,
    blocks,
    release,
  }
}

export type AdminPanelApi = ReturnType<typeof useAdminPanel>
