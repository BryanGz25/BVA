import { BTN_LINE } from './LiveUi'
import { useCsvExport } from '../../hooks/useAdminTools'
import type { ExportKind } from '../../services/adminInsightsService'
import { adminLive } from '../../content/es'

const { export: text } = adminLive

/** Descarga la tabla completa en CSV (para Excel). */
export default function ExportButton({ kind, label = text.button }: { kind: ExportKind; label?: string }) {
  const { busy, failed, run } = useCsvExport(kind)
  return (
    <span className="inline-flex items-center gap-2">
      <button type="button" disabled={busy} onClick={() => void run()} className={`${BTN_LINE} disabled:opacity-50`}>
        <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 2v8m0 0 3-3m-3 3L5 7M2.5 12.5v1h11v-1" />
        </svg>
        {busy ? text.busy : label}
      </button>
      {failed && <span role="alert" className="text-xs text-error">{text.failed}</span>}
    </span>
  )
}
