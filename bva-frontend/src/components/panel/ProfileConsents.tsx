import AdminCard from '../admin/AdminCard'
import PanelState from './PanelState'
import { useMyConsents } from '../../hooks/useProfile'
import { account } from '../../content/es'

const { profile: text } = account
const DATE = new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'short', year: 'numeric' })

/** Consentimientos propios: documento, versión, fecha y si se aceptó. */
export default function ProfileConsents() {
  const consents = useMyConsents()
  const list = consents.data ?? []
  return (
    <AdminCard title={text.consentsTitle} lead={text.consentsLead}>
      <PanelState loading={consents.loading} error={consents.error} empty={list.length === 0} emptyText={text.noConsents} onRetry={consents.reload} />
      {!consents.loading && !consents.error && list.length > 0 && (
        <ul className="m-0 grid list-none gap-2 p-0">
          {list.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-edge p-3 text-sm">
              <span className="font-semibold">{text.documents[c.document]}</span>
              <span className="text-dim">
                {text.version(c.version)} · {DATE.format(new Date(c.createdAt))}
              </span>
              <span className="rounded-full bg-subtle px-2.5 py-0.5 text-xs font-semibold">{c.accepted ? text.accepted : text.rejected}</span>
            </li>
          ))}
        </ul>
      )}
    </AdminCard>
  )
}
