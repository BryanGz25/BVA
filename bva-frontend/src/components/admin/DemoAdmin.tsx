import AdminSections from './AdminSections'
import AdminShell from './AdminShell'
import { useAdminPanel } from '../../hooks/useAdminPanel'
import { admin, adminLive } from '../../content/es'

/** Demostración con datos de ejemplo: solo se usa cuando no hay servidor. Nada se guarda. */
export default function DemoAdmin() {
  const api = useAdminPanel()
  return (
    <>
      {api.notice && (
        <p role="status" className="mt-3 flex items-center justify-between gap-3 rounded-md bg-success px-4 py-2 text-sm font-semibold text-white">
          {api.notice}
          <button type="button" onClick={api.clearNotice} aria-label={adminLive.closeNotice} className="cursor-pointer px-2">
            ×
          </button>
        </p>
      )}
      <AdminShell tabs={admin.tabs} current={api.tab} onTab={api.setTab}>
        <AdminSections api={api} />
      </AdminShell>
    </>
  )
}
