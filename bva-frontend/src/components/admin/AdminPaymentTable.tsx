import { Badge, Table } from './AdminCard'
import { admin } from '../../content/es'
import type { DemoTenant } from '../../config/adminDemo'
import { formatColones } from '../../utils/pricing'
import { formatDate, type Payment } from '../../utils/adminBilling'

type Props = {
  payments: readonly Payment[]
  tenants: readonly DemoTenant[]
  onMarkPaid: (id: number) => void
  /** En el detalle de una empresa no hace falta repetir su nombre. */
  showCompany?: boolean
}

const { payments: text } = admin

/** Tabla de pagos con su estado; los pendientes se pueden marcar como pagados. */
export default function AdminPaymentTable({
  payments,
  tenants,
  onMarkPaid,
  showCompany = true,
}: Props) {
  const nameOf = (id: number) => tenants.find((t) => t.id === id)?.name ?? '—'
  const head = showCompany ? [...text.head] : text.head.filter((h) => h !== 'Empresa')
  return (
    <Table
      head={head}
      rows={payments.map((p) => {
        const cells = [
          <span key="d" className="whitespace-nowrap">
            {formatDate(p.date)}
          </span>,
          ...(showCompany ? [nameOf(p.tenantId)] : []),
          text.concept[p.billing],
          p.method,
          <span key="a" className="font-semibold whitespace-nowrap">
            {formatColones(p.amount)}
          </span>,
          <Badge key="s">{p.status}</Badge>,
          p.status === 'Pendiente' ? (
            <button
              key="b"
              type="button"
              onClick={() => onMarkPaid(p.id)}
              className="min-h-9 cursor-pointer rounded-md border border-success px-3 text-xs font-semibold text-success transition-colors hover:bg-success hover:text-white"
            >
              {text.markPaid}
            </button>
          ) : (
            ''
          ),
        ]
        return cells
      })}
    />
  )
}
