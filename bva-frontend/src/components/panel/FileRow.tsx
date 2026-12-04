import { BTN_LINE, formatMoment } from '../admin/LiveUi'
import type { TenantFile } from '../../services/filesService'
import { fileKind, formatBytes } from '../../utils/tenantFiles'
import { panel } from '../../content/es'

const text = panel.files
const DANGER = 'min-h-9 cursor-pointer rounded-md border border-error bg-error px-3 text-xs font-semibold text-white'

type Props = {
  file: TenantFile
  canDownload: boolean
  canRemove: boolean
  busy: boolean
  downloading: boolean
  asking: boolean
  onDownload: () => void
  onAsk: () => void
  onConfirm: () => void
  onCancel: () => void
}

/** Un archivo: nombre, tipo, tamaño, quién lo subió y sus acciones según el rol. */
export default function FileRow({ file: f, canDownload, canRemove, busy, downloading, asking, onDownload, onAsk, onConfirm, onCancel }: Props) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-edge bg-surface p-3 text-sm text-fg">
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="font-semibold wrap-break-word">{f.name}</span>
        <span className="text-xs text-dim">
          {fileKind(f.mimeType)} · {formatBytes(f.sizeBytes)} · {f.uploadedBy ?? text.unknown} · {formatMoment(f.createdAt)}
        </span>
      </div>
      {asking ? (
        <div role="alertdialog" aria-label={text.confirm(f.name)} className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold">{text.confirm(f.name)}</span>
          <button type="button" className={DANGER} disabled={busy} onClick={onConfirm}>{text.yes}</button>
          <button type="button" className={BTN_LINE} disabled={busy} onClick={onCancel}>{text.no}</button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {canDownload && (
            <button type="button" className={BTN_LINE} disabled={downloading} onClick={onDownload}>
              {downloading ? text.downloading : text.download}
            </button>
          )}
          {canRemove && (
            <button type="button" className={BTN_LINE} disabled={busy} onClick={onAsk}>{text.remove}</button>
          )}
        </div>
      )}
    </li>
  )
}
