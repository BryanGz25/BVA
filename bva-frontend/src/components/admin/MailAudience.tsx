import ToggleChips from './ToggleChips'
import type { AdminMailApi } from '../../hooks/useAdminMail'
import type { MailPurpose } from '../../services/adminInsightsService'
import { adminLive } from '../../content/es'

const { mail: text, tenantStatus, industries, billing } = adminLive
const entries = <K extends string>(labels: Record<K, string>) => (Object.keys(labels) as K[]).map((id) => ({ id, label: labels[id] }))

/** Filtros de a quién va el correo, con el conteo en vivo y una muestra de destinatarios. */
export default function MailAudience({ mail }: { mail: AdminMailApi }) {
  const { audience, changeAudience, preview, counting, purpose, setPurpose } = mail
  return (
    <section aria-label={text.audience} className="grid content-start gap-5 rounded-xl border border-edge bg-subtle/40 p-5">
      <h3 className="font-display text-base font-semibold">{text.audience}</h3>
      {audience.tenantIds.length > 0 && (
        <p className="m-0 flex flex-wrap items-center gap-2 rounded-md border border-blue/40 bg-blue/5 p-3 text-sm">
          {text.chosen(audience.tenantIds.length)}
          <button type="button" onClick={mail.clearTenants} className="cursor-pointer font-semibold underline underline-offset-4">{text.clearChosen}</button>
        </p>
      )}
      <ToggleChips label={text.purpose} options={entries(text.purposes)} selected={[purpose]} onToggle={(id) => setPurpose(id as MailPurpose)} />
      <ToggleChips label={text.statuses} options={entries(tenantStatus)} selected={audience.tenantStatuses} onToggle={(id) => changeAudience('tenantStatuses', id)} />
      <ToggleChips label={text.industries} options={entries(industries)} selected={audience.industries} onToggle={(id) => changeAudience('industries', id)} allLabel={text.all} />
      <ToggleChips label={text.plans} options={entries(billing.plans)} selected={audience.plans} onToggle={(id) => changeAudience('plans', id)} allLabel={text.all} />
      <ToggleChips label={text.roles} options={entries(text.roleLabels)} selected={audience.roles} onToggle={(id) => changeAudience('roles', id)} />
      <div aria-live="polite" className="grid gap-2 rounded-lg border border-edge bg-surface p-4 text-sm">
        {counting || !preview ? (
          <p className="text-dim">{text.previewLoading}</p>
        ) : preview.recipients === 0 ? (
          <p className="font-semibold text-error">{text.previewNone}</p>
        ) : (
          <>
            <p className="font-display text-lg font-semibold">{text.preview(preview.recipients, preview.tenants)}</p>
            {preview.recipients > preview.max && <p className="font-semibold text-error">{text.previewMax(preview.max)}</p>}
            <p className="text-xs font-semibold text-dim uppercase">{text.sample}</p>
            <ul className="m-0 grid list-none gap-1 p-0 text-xs">
              {preview.sample.map((r) => (
                <li key={r.email} className="flex flex-wrap justify-between gap-x-3">
                  <span className="truncate">{r.name} · {r.tenant}</span>
                  <span className="break-all text-dim">{r.email}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  )
}
