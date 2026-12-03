import { useCallback, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useResource } from './useResource'
import { fetchStatement } from '../services/billingService'
import { canContract, invoiceSections, type InvoiceMode } from '../utils/billingStatement'

/**
 * Facturación del panel: el estado de cuenta, cómo se agrupa la factura (junta o por concepto),
 * si se puede contratar algo nuevo y los atajos a Agentes y Módulos.
 */
export function useBillingStatement() {
  const statement = useResource(fetchStatement)
  const [mode, setMode] = useState<InvoiceMode>('junta')
  const [, setParams] = useSearchParams()
  const data = statement.data

  const goTo = useCallback(
    (tab: 'agentes' | 'modulos' | 'plan') =>
      setParams((previous) => {
        const next = new URLSearchParams(previous)
        next.set('tab', tab)
        return next
      }),
    [setParams],
  )
  const print = useCallback(() => window.print(), [])

  return {
    ...statement,
    mode,
    setMode,
    sections: data ? invoiceSections(data, mode) : [],
    contract: data ? canContract(data.standing) : false,
    goTo,
    print,
  }
}

export type BillingApi = ReturnType<typeof useBillingStatement>
