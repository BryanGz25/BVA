import { useState } from 'react'
import LivePayments from './LivePayments'
import LiveSubscriptions from './LiveSubscriptions'

/**
 * Cobros de una empresa: su suscripción y sus pagos. Un cambio en una lista vuelve a leer la otra
 * (confirmar un pago puede renovar el periodo).
 */
export default function LiveCompanyBilling({ tenantId }: { tenantId: string }) {
  const [subscriptions, setSubscriptions] = useState(0)
  const [payments, setPayments] = useState(0)
  return (
    <div className="grid gap-6">
      <LiveSubscriptions key={`s${subscriptions}`} tenantId={tenantId} onChanged={() => setPayments((n) => n + 1)} />
      <LivePayments key={`p${payments}`} tenantId={tenantId} onChanged={() => setSubscriptions((n) => n + 1)} />
    </div>
  )
}
