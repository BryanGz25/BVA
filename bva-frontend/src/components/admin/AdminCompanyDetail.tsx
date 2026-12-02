import AdminCard, { Badge, StatTiles } from './AdminCard'
import AdminTenants from './AdminTenants'
import AdminSitePreview from './AdminSitePreview'
import AdminDesign from './AdminDesign'
import AdminBlocks from './AdminBlocks'
import AdminPaymentTable from './AdminPaymentTable'
import { admin, pricing } from '../../content/es'
import { formatColones } from '../../utils/pricing'
import { formatDate, planLabel, subscriptionState, tenantQuote } from '../../utils/adminBilling'
import type { AdminPanelApi } from '../../hooks/useAdminPanel'
import type { DemoTenant } from '../../config/adminDemo'

const { detail: text } = admin
const BUTTON =
  'min-h-10 cursor-pointer rounded-md border px-4 text-sm font-semibold transition-colors'

/**
 * Detalle de una empresa: cifras de su suscripción, acciones (suspender, cambiar la forma de pago,
 * plan o módulos), cómo se ve su página y sus pagos.
 */
export default function AdminCompanyDetail({
  tenant,
  api,
}: {
  tenant: DemoTenant
  api: AdminPanelApi
}) {
  const quote = tenantQuote(tenant)
  const suspended = tenant.status === 'Suspendida'
  const payments = api.payments.filter((p) => p.tenantId === tenant.id)

  return (
    <div className="grid gap-6">
      <button
        type="button"
        onClick={() => api.select(null)}
        className="w-fit cursor-pointer text-sm font-semibold text-dim hover:text-fg"
      >
        ← {text.back}
      </button>

      <AdminCard title={tenant.name} lead={`${planLabel(tenant)} · ${tenant.email}`}>
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <Badge>{subscriptionState(tenant, api.today)}</Badge>
          <button
            type="button"
            onClick={() => api.setStatus(tenant.id, suspended ? 'Activa' : 'Suspendida')}
            className={`${BUTTON} ${suspended ? 'border-success text-success dark:border-emerald-400 dark:text-emerald-300 hover:bg-success hover:text-white' : 'border-error text-error dark:border-red-400 dark:text-red-300 hover:bg-error hover:text-white'}`}
          >
            {suspended ? text.reactivate : text.suspend}
          </button>
          <button
            type="button"
            onClick={() => api.toggleBilling(tenant.id)}
            className={`${BUTTON} border-fg hover:bg-fg hover:text-surface`}
          >
            {tenant.billing === 'anual' ? text.toMonthly : text.toAnnual}
          </button>
        </div>
        <StatTiles
          items={[
            { label: text.monthly, value: `${formatColones(quote.perMonth)} ${pricing.perMonth}` },
            {
              label: text.billing,
              value: quote.yearlyCharge
                ? pricing.billedYearly(formatColones(quote.yearlyCharge))
                : pricing.billedMonthly,
            },
            { label: text.since, value: formatDate(tenant.since) },
            { label: text.nextCharge, value: formatDate(tenant.nextCharge) },
          ]}
        />
      </AdminCard>

      {tenant.kind === 'modular' ? (
        <AdminCard title={text.modules} lead={text.modulesLead}>
          <AdminTenants tenant={tenant} onToggle={api.toggleModule} />
        </AdminCard>
      ) : (
        <AdminCard title={text.plan}>
          <div role="radiogroup" aria-label={text.plan} className="flex flex-wrap gap-2">
            {pricing.blankPlans.map((p) => (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={tenant.plan === p.id}
                onClick={() => api.setPlan(tenant.id, p.id)}
                className={`${BUTTON} ${tenant.plan === p.id ? 'border-blue bg-blue text-white' : 'border-edge hover:border-fg'}`}
              >
                {p.name}
              </button>
            ))}
          </div>
        </AdminCard>
      )}

      <AdminCard title={admin.design.title} lead={admin.design.lead}>
        <AdminDesign tenant={tenant} onChange={api.setDesign} />
      </AdminCard>

      {tenant.kind === 'blanca' && (
        <AdminCard title={admin.design.blocksTitle} lead={admin.design.blocksLead}>
          <AdminBlocks tenant={tenant} onChange={api.setDesign} />
        </AdminCard>
      )}

      <AdminCard title={text.preview}>
        <AdminSitePreview tenant={tenant} />
      </AdminCard>

      <AdminCard title={text.payments}>
        {payments.length ? (
          <AdminPaymentTable
            payments={payments}
            tenants={api.tenants}
            onMarkPaid={api.markPaid}
            showCompany={false}
          />
        ) : (
          <p className="text-sm text-dim">{text.noPayments}</p>
        )}
      </AdminCard>
    </div>
  )
}
