import type { ReactNode } from 'react'
import AdminPagination from './AdminPagination'
import { usePagination } from '../../hooks/usePagination'

type Props = { title: string; lead?: string; /** Botones junto al título (exportar, agregar…). */ actions?: ReactNode; children: ReactNode }

/** Tarjeta con título, base de todas las secciones del panel (sigue el modo claro u oscuro). */
export default function AdminCard({ title, lead, actions, children }: Props) {
  return (
    <section className="min-w-0 rounded-xl border border-edge bg-surface p-6 text-fg shadow-[0_1px_2px_rgb(0_0_0/0.04),0_8px_24px_-12px_rgb(0_0_0/0.08)] transition-colors duration-300 dark:shadow-[0_1px_0_rgb(255_255_255/0.04)_inset,0_12px_32px_-16px_rgb(0_0_0/0.6)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-xl font-semibold tracking-tight">{title}</h2>
          {lead && <p className="mt-1 text-sm text-dim">{lead}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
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
  'En gracia': WARN,
  'En revisión': WARN,
  Pagada: GOOD,
  Fallida: BAD,
  'Por confirmar': WARN,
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
  // Tickets de soporte.
  'Por responder': WARN,
  'Esperando a BVA': WARN,
  'Esperando a la empresa': INFO,
  'Le respondimos': INFO,
  Resuelto: GOOD,
  Atrasado: BAD,
  Urgente: BAD,
  Alta: WARN,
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
export function StatTiles({ items }: { items: readonly { label: string; value: string; hint?: string }[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((s) => (
        <li
          key={s.label}
          className="group relative overflow-hidden rounded-xl border border-edge bg-surface p-5 text-fg shadow-[0_1px_2px_rgb(0_0_0/0.04)] transition-all duration-300 hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-[0_12px_28px_-14px_rgb(var(--accent-rgb)/0.45)] motion-reduce:hover:translate-y-0 dark:shadow-[0_1px_0_rgb(255_255_255/0.04)_inset]"
        >
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5 bg-linear-to-r from-accent/70 via-accent/30 to-transparent opacity-60 transition-opacity duration-300 group-hover:opacity-100" />
          <p className="text-sm text-dim">{s.label}</p>
          <p className="mt-2 font-display text-3xl font-semibold tracking-tight tabular-nums wrap-break-word">{s.value}</p>
          {s.hint && <p className="mt-1 text-xs text-dim">{s.hint}</p>}
        </li>
      ))}
    </ul>
  )
}

/** Se mudó a components/ui (lo usa también el sitio); se reexporta para no romper imports existentes. */
export { default as FilterChips } from '../ui/FilterChips'
