import type { ReactNode } from 'react'

type Props = { title: string; lead?: string; children: ReactNode }

/** Tarjeta blanca con título, base de todas las secciones del panel. */
export default function AdminCard({ title, lead, children }: Props) {
  return (
    <section className="rounded-lg border border-line bg-white p-6 text-ink">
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
}

/** Etiqueta de estado con color según su significado. */
export function Badge({ children }: { children: string }) {
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${BADGE[children] ?? 'bg-mist text-muted'}`}>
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
            <th key={h} className="py-2 pr-4 font-semibold">{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((cells, i) => (
          <tr key={i} className="border-b border-line last:border-0">
            {cells.map((c, j) => (
              <td key={j} className="py-3 pr-4 align-middle">{c}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
