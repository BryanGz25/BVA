import { computed, signal } from '@angular/core'
import { DEMO_BLOCKS, DEMO_TENANTS, type DemoTenant, type ModuleKey, type TenantStatus } from '../config/adminDemo'
import { BUSINESS_TEMPLATE } from '../config/chooser'
import { admin } from '../content/es'
import { addDays, adminStats, buildPayments, createTenant, todayIso, type NewCompanyInput, type Payment } from '../utils/adminBilling'

/**
 * Estado del panel: pestaña activa, empresas (módulos, plan, forma de pago y estado), pagos,
 * empresa abierta en detalle y bloqueos liberados. Todo con datos de ejemplo mientras la API
 * no esté conectada.
 */
export function useAdminPanel() {
  const today = todayIso()
  const tab = signal('overview')
  const tenants = signal<DemoTenant[]>(DEMO_TENANTS)
  const payments = signal<Payment[]>(buildPayments(DEMO_TENANTS, today))
  const selectedId = signal<number | null>(null)
  const notice = signal<string | null>(null)
  const released = signal<number[]>([])

  const update = (id: number, change: (t: DemoTenant) => DemoTenant) =>
    tenants.update((list) => list.map((t) => (t.id === id ? change(t) : t)))

  const setTab = (id: string) => {
    tab.set(id)
    selectedId.set(null)
  }
  const toggleModule = (tenantId: number, key: ModuleKey) =>
    update(tenantId, (t) => ({ ...t, modules: t.modules.includes(key) ? t.modules.filter((m) => m !== key) : [...t.modules, key] }))
  const setStatus = (id: number, status: TenantStatus) => update(id, (t) => ({ ...t, status }))
  const setPlan = (id: number, plan: string) => update(id, (t) => ({ ...t, plan }))
  const toggleBilling = (id: number) => update(id, (t) => ({ ...t, billing: t.billing === 'anual' ? 'mensual' : 'anual' }))
  /** Cambia el diseño de la página de una empresa (estilo, color o letra). */
  const setDesign = (id: number, design: Partial<DemoTenant['site']>) => update(id, (t) => ({ ...t, site: { ...t.site, ...design } }))

  const addCompany = (input: NewCompanyInput) => {
    const id = Math.max(0, ...tenants().map((t) => t.id)) + 1
    const tenant = createTenant(input, id, today, BUSINESS_TEMPLATE[input.business] ?? BUSINESS_TEMPLATE.otro)
    tenants.update((list) => [tenant, ...list])
    notice.set(admin.newCompany.created(tenant.name))
    selectedId.set(id)
  }

  /** Marca un cobro como pagado y, si era el del ciclo actual, corre el próximo cobro. */
  const markPaid = (paymentId: number) => {
    const payment = payments().find((p) => p.id === paymentId)
    if (!payment) return
    payments.update((list) => list.map((p) => (p.id === paymentId ? { ...p, status: 'Pagado' } : p)))
    update(payment.tenantId, (t) =>
      t.nextCharge === payment.date ? { ...t, status: 'Activa', nextCharge: addDays(t.nextCharge, t.billing === 'anual' ? 365 : 30) } : t,
    )
  }

  const release = (id: number) => released.update((list) => [...list, id])
  const blocks = computed(() => DEMO_BLOCKS.filter((b) => !released().includes(b.id)))
  const stats = computed(() => adminStats(tenants(), payments()))
  const selected = computed(() => tenants().find((t) => t.id === selectedId()) ?? null)

  return {
    tab, setTab, today, tenants, toggleModule, setStatus, setPlan, toggleBilling, setDesign, addCompany, payments, markPaid,
    selected, select: (id: number | null) => selectedId.set(id), notice, clearNotice: () => notice.set(null), stats, blocks, release,
  }
}

export type AdminPanelApi = ReturnType<typeof useAdminPanel>
