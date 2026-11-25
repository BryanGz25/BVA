import { admin } from '../../content/es'
import AdminCard, { Table } from './AdminCard'

type Block = { id: number; kind: string; target: string; reason: string; since: string }
type Props = { blocks: Block[]; onRelease: (id: number) => void }

/** Bloqueos por IP y usuario; solo el super administrador los libera. */
export default function AdminSecurity({ blocks, onRelease }: Props) {
  return (
    <AdminCard title={admin.security.title} lead={admin.security.lead}>
      <Table
        head={['Tipo', 'Objetivo', 'Motivo', 'Desde', '']}
        rows={blocks.map((b) => [
          b.kind,
          b.target,
          b.reason,
          b.since,
          <button
            key="r"
            type="button"
            onClick={() => onRelease(b.id)}
            className="min-h-9 cursor-pointer rounded-md border border-ink px-3 text-xs font-semibold transition-colors hover:bg-ink hover:text-white"
          >
            {admin.security.release}
          </button>,
        ])}
      />
    </AdminCard>
  )
}
