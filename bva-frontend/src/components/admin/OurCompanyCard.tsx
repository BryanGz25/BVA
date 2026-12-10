import { BTN_LINE, formatDay } from './LiveUi'
import { initials } from '../../utils/blankPreview'
import type { PlatformCompany } from '../../services/adminTenantService'
import { adminLive } from '../../content/es'

const { companies: text, tenantStatus } = adminLive

/** BVA arriba de la lista: una sola empresa con sus socios (los dueños), aparte de los clientes. */
export default function OurCompanyCard({ company, onOpen }: { company: PlatformCompany | null | undefined; onOpen: () => void }) {
  if (company === undefined) return null
  if (company === null) {
    return <p className="mb-5 rounded-lg border border-dashed border-edge bg-subtle p-4 text-sm text-dim">{text.ours.missing}</p>
  }
  return (
    <section
      aria-label={text.ours.eyebrow}
      className="mb-6 grid gap-4 rounded-xl border border-blue/25 bg-[linear-gradient(135deg,rgb(47_91_255/0.08),transparent_60%)] p-5 md:grid-cols-[minmax(0,1fr)_auto]"
    >
      <div className="flex min-w-0 items-center gap-4">
        <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-lg bg-ink font-display text-lg font-bold text-white">
          {initials(company.name)}
        </span>
        <div className="min-w-0">
          <p className="text-xs font-bold tracking-[0.16em] text-blue-strong uppercase dark:text-blue-soft">{text.ours.eyebrow}</p>
          <p className="font-display text-lg font-semibold">{company.name}</p>
          <p className="text-xs text-dim">
            {tenantStatus[company.status]} · {text.ours.partners(company.partners.length)} · {text.ours.lead}
          </p>
        </div>
      </div>
      <div className="flex items-center md:justify-end">
        <button type="button" onClick={onOpen} className={BTN_LINE}>{text.ours.open}</button>
      </div>
      {company.partners.length === 0 ? (
        <p className="text-sm text-dim md:col-span-2">{text.ours.noPartners}</p>
      ) : (
        <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3 md:col-span-2">
          {company.partners.map((p) => (
            <li key={p.id} className="flex min-w-0 items-center gap-3 rounded-lg border border-edge bg-surface p-3">
              <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-blue/12 text-sm font-semibold text-blue-strong dark:text-blue-soft">
                {initials(p.fullName)}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-sm font-semibold">{p.fullName}</span>
                <span className="truncate text-xs text-dim">{p.email}</span>
                <span className="text-xs text-dim">{p.lastLoginAt ? text.ours.lastLogin(formatDay(p.lastLoginAt)) : text.ours.neverLogged}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
