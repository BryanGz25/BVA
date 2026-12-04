import AdminCard from '../admin/AdminCard'
import PanelState from './PanelState'
import FileRow from './FileRow'
import { BTN_MAIN, Feedback, Pager } from '../admin/LiveUi'
import { useTenantFiles } from '../../hooks/useTenantFiles'
import { FILE_ACCEPT } from '../../utils/tenantFiles'
import type { TenantRole } from '../../services/tenantPanelService'
import { panel } from '../../content/es'

const text = panel.files

/** Archivos de la empresa (módulo de agentes de IA). Cada rol ve solo las acciones que tiene. */
export default function PanelFiles({ role }: { role: TenantRole }) {
  const f = useTenantFiles(role)
  return (
    <AdminCard title={text.title} lead={text.lead}>
      {f.rights.upload ? (
        <label className={`${BTN_MAIN} mb-4 inline-flex w-fit items-center ${f.action.busy ? 'pointer-events-none opacity-60' : ''}`}>
          {f.action.busy ? text.uploading : text.choose}
          <input
            type="file"
            accept={FILE_ACCEPT}
            className="sr-only"
            disabled={f.action.busy}
            onChange={(e) => {
              void f.upload(e.target.files?.[0])
              // Así se puede volver a elegir el mismo archivo después de un error.
              e.target.value = ''
            }}
          />
        </label>
      ) : (
        <p className="mb-4 rounded-md bg-subtle p-3 text-sm">{text.viewerNote}</p>
      )}
      <div aria-live="polite" className="mb-3">
        <Feedback state={f.action.state} />
      </div>
      <PanelState loading={f.loading} error={f.error} empty={!f.items.length} emptyText={text.empty} onRetry={f.reload} />
      {!f.loading && !f.error && f.items.length > 0 && (
        <ul className="m-0 grid list-none gap-2 p-0">
          {f.items.map((file) => (
            <FileRow
              key={file.id}
              file={file}
              canDownload={f.rights.download}
              canRemove={f.rights.remove}
              busy={f.action.busy}
              downloading={f.downloading === file.id}
              asking={f.asking?.id === file.id}
              onDownload={() => void f.download(file)}
              onAsk={() => f.ask(file)}
              onConfirm={() => void f.confirmRemove()}
              onCancel={f.cancel}
            />
          ))}
        </ul>
      )}
      <Pager page={f.page} pages={f.pages} onPage={f.setPage} />
    </AdminCard>
  )
}
