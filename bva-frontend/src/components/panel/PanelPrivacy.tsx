import { Link } from 'react-router-dom'
import AdminCard from '../admin/AdminCard'
import Button from '../ui/Button'
import Checkbox from '../ui/Checkbox'
import TextInput from '../ui/TextInput'
import StatusMessage from '../ui/StatusMessage'
import { downloadFile, usePanelPrivacy } from '../../hooks/usePanelData'
import { LEGAL_LINKS } from '../../config/navigation'
import { myDataFile } from '../../utils/tenantPanel'
import { panel } from '../../content/es'
import type { TenantSession } from '../../hooks/useTenantSession'

const { privacy: text } = panel
const DATE = new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'short', year: 'numeric' })

/**
 * Derechos de la persona (Ley 8968): descargar sus datos, documentos legales y pedir la baja de su
 * cuenta confirmando con su contraseña. BVA la revisa y anonimiza la cuenta.
 */
export default function PanelPrivacy({ session }: { session: TenantSession }) {
  const p = usePanelPrivacy()
  const { user, tenant } = session
  const history = p.history.data ?? []
  const download = () => {
    const file = myDataFile({ user, company: tenant ? { name: tenant.name, slug: tenant.slug } : null, deletionRequests: history })
    downloadFile(file.name, file.content)
  }
  return (
    <div className="grid gap-6">
      <AdminCard title={text.title} lead={text.lead}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2 rounded-md bg-subtle p-4">
            <p className="font-semibold">{text.mine}</p>
            <p className="text-sm text-dim">{text.downloadHelp}</p>
            <Button variant="secondary" onClick={download} className="self-start">{text.download}</Button>
            <p className="text-xs text-dim">{text.correct}</p>
          </div>
          <div className="flex flex-col gap-2 rounded-md bg-subtle p-4">
            <p className="font-semibold">{text.docs}</p>
            <ul className="m-0 flex list-none flex-col gap-1 p-0 text-sm">
              {LEGAL_LINKS.map((l) => (
                <li key={l.to}><Link to={l.to} className="text-blue-strong dark:text-blue-soft underline-offset-4 hover:underline">{l.label}</Link></li>
              ))}
            </ul>
          </div>
        </div>
      </AdminCard>

      <AdminCard title={text.deleteTitle} lead={text.deleteLead}>
        {user?.role === 'owner' && <p className="mb-4 rounded-md bg-[rgba(245,158,11,0.12)] p-3 text-sm">{text.ownerNote}</p>}
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            void p.submit()
          }}
          className="grid gap-4"
        >
          <TextInput id="del-password" name="password" type="password" label={text.password} autoComplete="current-password" value={p.password} onChange={(e) => p.setPassword(e.target.value)} />
          <TextInput id="del-reason" name="reason" label={text.reason} maxLength={500} value={p.reason} onChange={(e) => p.setReason(e.target.value)} />
          <Checkbox id="del-confirm" name="confirm" label={text.confirm} checked={p.confirmed} onChange={(e) => p.setConfirmed(e.target.checked)} />
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" variant="secondary" disabled={p.state.status === 'sending'} className="border-error text-error hover:bg-error hover:text-white">
              {p.state.status === 'sending' ? text.sending : text.submit}
            </Button>
            <StatusMessage tone={p.state.status === 'ok' ? 'ok' : p.state.status === 'error' ? 'error' : 'neutral'}>{p.state.message}</StatusMessage>
          </div>
        </form>
        {history.length > 0 && (
          <div className="mt-6 flex flex-col gap-2">
            <p className="text-sm font-semibold">{text.history}</p>
            <ul className="m-0 grid list-none gap-2 p-0">
              {history.map((h) => (
                <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-edge p-3 text-sm">
                  <span>{DATE.format(new Date(h.createdAt))}{h.reason ? ` · ${h.reason}` : ''}</span>
                  <span className="rounded-full bg-subtle px-2.5 py-0.5 text-xs font-semibold">{text.statuses[h.status]}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </AdminCard>
    </div>
  )
}
