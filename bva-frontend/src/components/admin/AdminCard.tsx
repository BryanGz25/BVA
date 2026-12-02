import type { ReactNode } from 'react'
import AdminPagination from './AdminPagination'
import { usePagination } from '../../hooks/usePagination'

type Props = { title: string; lead?: string; children: ReactNode }

/** Tarjeta con título, base de todas las secciones del panel (sigue el modo claro u oscuro). */
export default function AdminCard({ title, lead, children }: Props) {
  return (
    <section className="min-w-0 rounded-lg border border-edge bg-surface p-6 text-fg shadow-sm transition-colors duration-300">
      <h2 className="font-display text-xl font-semibold">{title}</h2>
      {lead && <p className="mt-1 text-sm text-dim">{lead}</p>}
      <div className="mt-5 overflow-x-auto">{children}</div>
    </section>
  )
}

const GOOD = 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
const INFO = 'bg-blue/12 text-blue-strong dark:text-blue-soft'
const WARN = 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
const BAD = 'bg-red-500/12 text-error dark:text-red-300'

const BADGE: Record<string, string> = {
  Activa: GOOD,
  Activo: GOOD,
  Vigente: GOOD,
  Ganada: GOOD,
  'Al día': GOOD,
  Pagado: GOOD,
  Ganado: GOOD,
  Confirmada: GOOD,
  Completada: GOOD,
  Entregado: GOOD,
  Nueva: INFO,
  Nuevo: INFO,
  Programada: INFO,
  'En prueba': INFO,
  Contactado: INFO,
  Hospedado: INFO,
  Enviado: INFO,
  'Por vencer': WARN,
  Pendiente: WARN,
  Calificado: WARN,
  'Por reponer': WARN,
  'Pago pendiente': WARN,
  Pausada: WARN,
  Pausado: WARN,
  Reembolsado: WARN,
  Suspendida: BAD,
  Vencida: BAD,
  Rechazado: BAD,
  Perdido: BAD,
  Cancelada: BAD,
  Cancelado: BAD,
  'No asistió': BAD,
}

/** Etiqueta de estado con color según su significado. */
export function Badge({ children }: { children: string }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${BADGE[children] ?? 'bg-subtle text-dim'}`}
    >
      {children}
    </span>
  )
}

/**
 * Tabla con encabezados; si hay muchas filas, las divide en páginas. Con `paginate={false}` muestra
 * todas las filas recibidas: para las secciones que ya paginan en el servidor (con su `Pager`).
 */
export function Table({
  head,
  rows,
  paginate = true,
}: {
  head: string[]
  rows: ReactNode[][]
  paginate?: boolean
}) {
  const paged = usePagination(rows)
  const { page, pages, setPage, from, to, total } = paged
  const visible = paginate ? paged.visible : rows
  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full min-w-136 text-left text-sm">
          <thead>
            <tr className="border-b border-edge text-xs tracking-wide text-dim uppercase">
              {head.map((h, i) => (
                <th key={`${h}-${i}`} className="py-2 pr-4 font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody key={page} className="animate-fade-in">
            {visible.map((cells, i) => (
              <tr
                key={i}
                className="border-b border-edge transition-colors last:border-0 hover:bg-subtle/60"
              >
                {cells.map((c, j) => (
                  <td key={j} className="py-3 pr-4 align-middle">
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {paginate && pages > 1 && (
        <AdminPagination
          page={page}
          pages={pages}
          from={from}
          to={to}
          total={total}
          onChange={setPage}
        />
      )}
    </>
  )
}

/** Fila de cifras clave (tarjetas) para la parte superior de cada sección. */
export function StatTiles({ items }: { items: readonly { label: string; value: string }[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((s) => (
        <li
          key={s.label}
          className="rounded-lg border border-edge bg-surface p-5 text-fg shadow-sm transition-colors duration-300"
        >
          <p className="text-sm text-dim">{s.label}</p>
          <p className="mt-2 font-display text-2xl font-semibold wrap-break-word">{s.value}</p>
        </li>
      ))}
    </ul>
  )
}

/** Botones de filtro con su cantidad, para las tablas del panel. */
export function FilterChips<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly { id: T; label: string; count?: number }[]
  value: T
  onChange: (id: T) => void
  label: string
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className={`min-h-9 cursor-pointer rounded-full border px-3 text-xs font-semibold transition-colors ${
            value === o.id
              ? 'border-fg bg-fg text-surface'
              : 'border-edge bg-surface text-dim hover:text-fg'
          }`}
        >
          {o.label}
          {o.count !== undefined && <span className="ml-1.5 opacity-70">{o.count}</span>}
        </button>
      ))}
    </div>
  )
}
