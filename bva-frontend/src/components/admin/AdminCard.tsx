import type { ReactNode } from 'react'

type Props = { title: string; lead?: string; children: ReactNode }

/** Tarjeta blanca con título, base de todas las secciones del panel. */
export default function AdminCard({ title, lead, children }: Props) {
  return (
    <section className="min-w-0 rounded-lg border border-line bg-white p-6 text-ink">
      <h2 className="font-display text-xl font-semibold">{title}</h2>
      {lead && <p className="mt-1 text-sm text-muted">{lead}</p>}
      <div className="mt-5 overflow-x-auto">{children}</div>
    </section>
  )
}

const BADGE: Record<string, string> = {
  Activa: 'bg-teal-50 text-success',
  Activo: 'bg-teal-50 text-success',
  Vigente: 'bg-teal-50 text-success',
  Ganada: 'bg-teal-50 text-success',
  Nueva: 'bg-blue/10 text-blue-strong',
  Programada: 'bg-blue/10 text-blue-strong',
  Suspendida: 'bg-red-50 text-error',
  'Al día': 'bg-teal-50 text-success',
  Pagado: 'bg-teal-50 text-success',
  'En prueba': 'bg-blue/10 text-blue-strong',
  'Por vencer': 'bg-amber-50 text-amber-700',
  Pendiente: 'bg-amber-50 text-amber-700',
  Vencida: 'bg-red-50 text-error',
  Rechazado: 'bg-red-50 text-error',
}

/** Etiqueta de estado con color según su significado. */
export function Badge({ children }: { children: string }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${BADGE[children] ?? 'bg-mist text-muted'}`}
    >
      {children}
    </span>
  )
}

/** Tabla simple con encabezados y filas ya armadas. */
export function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <table className="w-full min-w-[34rem] text-left text-sm">
      <thead>
        <tr className="border-b border-line text-xs tracking-wide text-muted uppercase">
          {head.map((h) => (
            <th key={h} className="py-2 pr-4 font-semibold">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((cells, i) => (
          <tr key={i} className="border-b border-line last:border-0">
            {cells.map((c, j) => (
              <td key={j} className="py-3 pr-4 align-middle">
                {c}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** Fila de cifras clave (tarjetas) para la parte superior de cada sección. */
export function StatTiles({ items }: { items: readonly { label: string; value: string }[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((s) => (
        <li key={s.label} className="rounded-lg border border-line bg-white p-5 text-ink">
          <p className="text-sm text-muted">{s.label}</p>
          <p className="mt-2 font-display text-2xl font-semibold break-words">{s.value}</p>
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
              ? 'border-ink bg-ink text-white'
              : 'border-line bg-white text-muted hover:text-ink'
          }`}
        >
          {o.label}
          {o.count !== undefined && <span className="ml-1.5 opacity-70">{o.count}</span>}
        </button>
      ))}
    </div>
  )
}
