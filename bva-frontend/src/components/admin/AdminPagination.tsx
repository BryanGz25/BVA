import { admin } from '../../content/es'

type Props = {
  page: number
  pages: number
  from: number
  to: number
  total: number
  onChange: (page: number) => void
}

const { pagination: text } = admin
const BUTTON =
  'min-h-8 min-w-8 cursor-pointer rounded-md px-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40'

/** Páginas numeradas; con muchas páginas muestra la primera, la última y las vecinas. */
function pageList(page: number, pages: number): (number | '…')[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1)
  const near = [page - 1, page, page + 1].filter((p) => p > 1 && p < pages)
  const list: (number | '…')[] = [1]
  if (near[0] > 2) list.push('…')
  list.push(...near)
  if (near[near.length - 1] < pages - 1) list.push('…')
  list.push(pages)
  return list
}

/** Pie de tabla: rango mostrado y controles para cambiar de página. */
export default function AdminPagination({ page, pages, from, to, total, onChange }: Props) {
  return (
    <nav
      aria-label={text.label}
      className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-edge pt-4"
    >
      <p className="text-xs text-dim">{text.range(from, to, total)}</p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onChange(page - 1)}
          disabled={page === 1}
          className={`${BUTTON} text-dim hover:bg-subtle hover:text-fg`}
        >
          ‹ {text.previous}
        </button>
        {pageList(page, pages).map((p, i) =>
          p === '…' ? (
            <span key={`gap-${i}`} className="px-1 text-xs text-dim">
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => onChange(p)}
              aria-label={text.page(p)}
              aria-current={p === page ? 'page' : undefined}
              className={`${BUTTON} ${p === page ? 'bg-accent text-accent-contrast' : 'text-dim hover:bg-subtle hover:text-fg'}`}
            >
              {p}
            </button>
          ),
        )}
        <button
          type="button"
          onClick={() => onChange(page + 1)}
          disabled={page === pages}
          className={`${BUTTON} text-dim hover:bg-subtle hover:text-fg`}
        >
          {text.next} ›
        </button>
      </div>
    </nav>
  )
}
