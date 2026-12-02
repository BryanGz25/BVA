import PanelState from '../panel/PanelState'
import { useCrmLoad } from '../../hooks/useCrmLoad'
import { useFocusOnMount } from '../../hooks/useFocusOnMount'
import { crm } from '../../content/es'
import type { DetailSection } from '../../utils/crm'
import { SMALL_BUTTON } from './crmClasses'

type Props = { title: string; path: string; sections: (data: unknown) => DetailSection[]; onClose: () => void }

/** Ficha de un registro: historial del cliente, líneas del pedido o kardex del producto. */
export default function CrmDetail({ title, path, sections, onClose }: Props) {
  const { data, loading, error, reload } = useCrmLoad<unknown>(path)
  const ref = useFocusOnMount<HTMLHeadingElement>()
  const list = data && !loading && !error ? sections(data) : []
  return (
    <section className="grid gap-3 rounded-md border border-fg bg-subtle p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 ref={ref} tabIndex={-1} className="min-w-0 scroll-mt-28 font-display text-lg font-semibold wrap-break-word">{title}</h3>
        <button type="button" onClick={onClose} className={SMALL_BUTTON}>{crm.close}</button>
      </div>
      <PanelState loading={loading} error={error} empty={!loading && !error && list.every((s) => !s.lines.length)} emptyText={crm.detail.noHistory} onRetry={reload} />
      {list.filter((s) => s.lines.length).map((section) => (
        <div key={section.title} className="rounded-md bg-surface p-3">
          <h4 className="text-xs font-semibold tracking-wide text-dim uppercase">{section.title}</h4>
          <ul className="m-0 mt-2 grid list-none gap-1 p-0 text-sm">
            {section.lines.map((line, i) => (
              <li key={i} className="wrap-break-word">{line}</li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  )
}
