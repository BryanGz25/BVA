import { crm } from '../../content/es'
import { SMALL_BUTTON } from './crmClasses'

/** Anterior y siguiente; no aparece si todo cabe en una página. */
export default function CrmPager({ page, pages, onPage }: { page: number; pages: number; onPage: (page: number) => void }) {
  if (pages <= 1) return null
  return (
    <nav aria-label={crm.page(page, pages)} className="flex flex-wrap items-center justify-between gap-3 text-sm">
      <button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)} className={SMALL_BUTTON}>← {crm.prev}</button>
      <span className="text-muted">{crm.page(page, pages)}</span>
      <button type="button" disabled={page >= pages} onClick={() => onPage(page + 1)} className={SMALL_BUTTON}>{crm.next} →</button>
    </nav>
  )
}
